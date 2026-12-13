import { NextResponse } from "next/server";
import { getAdminSupabase } from "@/lib/supabase-server";
import { normalizeKenyanPhone } from "@/lib/phone";
import { deliveryFeeKes, RESTAURANT } from "@/lib/business";
import { FALLBACK_MENU } from "@/lib/menu-data";

export const dynamic = "force-dynamic";

const ORDER_TYPES = new Set(["dine_in", "takeaway", "delivery"]);
const PAYMENT_METHODS = new Set(["mpesa", "pay_at_cafe", "pay_on_collection", "pay_after_delivery"]);
const VALID_PAYMENT_FOR_TYPE: Record<string, Set<string>> = {
  dine_in: new Set(["mpesa", "pay_at_cafe"]),
  takeaway: new Set(["mpesa", "pay_on_collection"]),
  delivery: new Set(["mpesa", "pay_after_delivery"]),
};

function genOrderNumber(): string {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return `JR-${s}`;
}

async function roadDistance(lat: number, lng: number): Promise<number | null> {
  const url =
    `https://router.project-osrm.org/route/v1/driving/` +
    `${RESTAURANT.lng},${RESTAURANT.lat};${lng},${lat}?overview=false`;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const res = await fetch(url, { signal: controller.signal, cache: "no-store" });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    const d = data?.routes?.[0]?.distance;
    return typeof d === "number" ? Math.round(d) : null;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  const sb = getAdminSupabase();
  if (!sb) {
    return NextResponse.json(
      { error: "The ordering system is not connected to its database yet. Please contact us on WhatsApp to order, or try again later." },
      { status: 503 }
    );
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  // --- phone ---
  const phone = normalizeKenyanPhone(body.customerPhone);
  if (!phone) {
    return NextResponse.json(
      { error: "INVALID PHONE NUMBER. Enter a valid Kenyan mobile number, e.g. 0712345678." },
      { status: 400 }
    );
  }

  // --- basics ---
  const customerName = String(body.customerName || "").trim();
  if (customerName.length < 2 || customerName.length > 80) {
    return NextResponse.json({ error: "Please enter your name." }, { status: 400 });
  }

  const orderType = String(body.orderType || "");
  if (!ORDER_TYPES.has(orderType)) {
    return NextResponse.json({ error: "Please choose Dining In, Takeaway or Delivery." }, { status: 400 });
  }

  const paymentMethod = String(body.paymentMethod || "");
  if (!PAYMENT_METHODS.has(paymentMethod) || !VALID_PAYMENT_FOR_TYPE[orderType].has(paymentMethod)) {
    return NextResponse.json({ error: "Please choose a valid payment method." }, { status: 400 });
  }

  // --- items: prices are ALWAYS recalculated server-side from the DB ---
  const rawItems = Array.isArray(body.items) ? body.items : [];
  if (rawItems.length === 0) {
    return NextResponse.json({ error: "Your cart is empty." }, { status: 400 });
  }

  // Load products from DB (owner-managed prices). Fall back to the seed menu
  // only if the DB has no products yet.
  let dbProducts: any[] = [];
  const { data: prods } = await sb.from("products").select("id,name,price_kes,is_available");
  if (prods && prods.length > 0) dbProducts = prods;

  const priced: { product_id: string | null; name: string; unit_price: number; quantity: number; line_total: number }[] = [];
  for (const it of rawItems) {
    const qty = Math.floor(Number(it?.quantity));
    if (!isFinite(qty) || qty < 1 || qty > 50) {
      return NextResponse.json({ error: "Invalid item quantity." }, { status: 400 });
    }
    const idOrName = String(it?.id || it?.name || "").trim();
    const nameKey = String(it?.name || "").trim().toLowerCase();
    let p = dbProducts.find((x) => x.id === idOrName) ||
            dbProducts.find((x) => String(x.name).toLowerCase() === nameKey);
    let unit: number | null = p ? Number(p.price_kes) : null;
    let pid: string | null = p ? p.id : null;
    let displayName: string = p ? p.name : String(it?.name || "");

    if (!p) {
      const fb = FALLBACK_MENU.find((f) => f.id === idOrName || f.name.toLowerCase() === nameKey);
      if (fb) {
        unit = fb.price;
        pid = null;
        displayName = fb.name;
      }
    }
    if (unit === null || !displayName) {
      return NextResponse.json(
        { error: `We could not price "${it?.name || "an item"}". Please refresh your cart and try again.` },
        { status: 400 }
      );
    }
    priced.push({
      product_id: pid,
      name: displayName,
      unit_price: unit,
      quantity: qty,
      line_total: Math.round(unit * qty * 100) / 100,
    });
  }

  const subtotal = Math.round(priced.reduce((s, i) => s + i.line_total, 0) * 100) / 100;

  // --- per-type fields ---
  let tableNumber: string | null = null;
  let collectionNotes: string | null = null;
  let deliveryLocation: string | null = null, deliveryEstate: string | null = null,
      deliveryBuilding: string | null = null, deliveryNotes: string | null = null;
  let deliveryLat: number | null = null, deliveryLng: number | null = null, distanceM: number | null = null;
  let deliveryFee = 0;

  if (orderType === "dine_in") {
    tableNumber = String(body.tableNumber || "").trim() || null;
    if (!tableNumber) return NextResponse.json({ error: "Please enter your table number." }, { status: 400 });
  } else if (orderType === "takeaway") {
    collectionNotes = String(body.collectionNotes || "").trim() || null;
  } else {
    deliveryLocation = String(body.deliveryLocation || "").trim();
    deliveryEstate = String(body.deliveryEstate || "").trim() || null;
    deliveryBuilding = String(body.deliveryBuilding || "").trim() || null;
    deliveryNotes = String(body.deliveryNotes || "").trim() || null;
    deliveryLat = Number(body.deliveryLat);
    deliveryLng = Number(body.deliveryLng);
    if (!deliveryLocation || deliveryLocation.length < 5) {
      return NextResponse.json({ error: "Please provide your delivery location." }, { status: 400 });
    }
    if (!isFinite(deliveryLat) || !isFinite(deliveryLng)) {
      return NextResponse.json({ error: "Please set your delivery location using GPS or search." }, { status: 400 });
    }
    distanceM = await roadDistance(deliveryLat, deliveryLng);
    if (distanceM === null) {
      return NextResponse.json(
        { error: "We could not calculate the delivery route right now. Please press 'Use my location' or search again, then retry." },
        { status: 422 }
      );
    }
    deliveryFee = deliveryFeeKes(distanceM);
  }

  // --- pay-after-delivery gate (owner-controlled) ---
  if (paymentMethod === "pay_after_delivery") {
    const { data: setting } = await sb.from("settings").select("value").eq("key", "pay_after_delivery_enabled").maybeSingle();
    if (!setting || setting.value?.enabled !== true) {
      return NextResponse.json(
        { error: "Pay after delivery is currently disabled. Please pay via M-Pesa before delivery." },
        { status: 400 }
      );
    }
  }

  const total = Math.round((subtotal + deliveryFee) * 100) / 100;
  const isMpesa = paymentMethod === "mpesa";
  const status = isMpesa ? "pending_payment" : "order_received";
  const paymentStatus = isMpesa ? "pending" : "not_required";

  // --- insert ---
  for (let attempt = 0; attempt < 3; attempt++) {
    const orderNumber = genOrderNumber();
    const { data: order, error } = await sb
      .from("orders")
      .insert({
        order_number: orderNumber,
        customer_name: customerName,
        customer_phone: phone,
        order_type: orderType,
        table_number: tableNumber,
        collection_notes: collectionNotes,
        delivery_location: deliveryLocation,
        delivery_estate: deliveryEstate,
        delivery_building: deliveryBuilding,
        delivery_notes: deliveryNotes,
        delivery_lat: deliveryLat,
        delivery_lng: deliveryLng,
        delivery_distance_m: distanceM,
        delivery_fee_kes: deliveryFee,
        subtotal_kes: subtotal,
        total_kes: total,
        payment_method: paymentMethod,
        payment_status: paymentStatus,
        status,
      })
      .select("id,order_number,total_kes,delivery_fee_kes,subtotal_kes")
      .single();

    if (error || !order) {
      // unique-violation on order_number → retry with a new number; otherwise stop
      if (error && (error as any).code === "23505") continue;
      console.error("order insert failed", error);
      return NextResponse.json(
        { error: "We could not save your order. Nothing was charged — please try again." },
        { status: 500 }
      );
    }

    const { error: itemsError } = await sb.from("order_items").insert(
      priced.map((i) => ({ ...i, order_id: order.id }))
    );
    if (itemsError) {
      console.error("items insert failed", itemsError);
      await sb.from("orders").delete().eq("id", order.id);
      return NextResponse.json(
        { error: "We could not save your order items. Nothing was charged — please try again." },
        { status: 500 }
      );
    }

    await sb.from("order_status_history").insert({ order_id: order.id, status, note: "Order placed online" });
    await sb.from("customers").upsert({ phone, name: customerName }, { onConflict: "phone" });

    return NextResponse.json({
      ok: true,
      orderNumber: order.order_number,
      subtotal,
      deliveryFee,
      total,
    });
  }

  return NextResponse.json({ error: "Could not generate an order number. Please try again." }, { status: 500 });
}
