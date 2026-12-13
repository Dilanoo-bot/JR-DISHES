import { NextResponse } from "next/server";
import { getAdminSupabase } from "@/lib/supabase-server";
import { normalizeKenyanPhone } from "@/lib/phone";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const sb = getAdminSupabase();
  if (!sb) return NextResponse.json({ error: "Database not configured." }, { status: 503 });

  const body = await req.json().catch(() => null);
  const phone = normalizeKenyanPhone(body?.phone);
  const orderNumber = String(body?.orderNumber || "").trim().toUpperCase();
  if (!phone) {
    return NextResponse.json({ error: "INVALID PHONE NUMBER. Use the number you ordered with." }, { status: 400 });
  }
  if (!/^JR-[A-Z0-9]{4,8}$/.test(orderNumber)) {
    return NextResponse.json({ error: "Enter your order number, e.g. JR-ABC123." }, { status: 400 });
  }

  const { data: order, error } = await sb
    .from("orders")
    .select(
      `id, order_number, customer_name, customer_phone, order_type, table_number, collection_notes,
       delivery_location, delivery_estate, delivery_building, delivery_notes,
       delivery_distance_m, delivery_fee_kes, subtotal_kes, total_kes,
       payment_method, payment_status, status, created_at,
       order_items ( id, name, unit_price, quantity, line_total ),
       payments ( id, transaction_code, amount_kes, payer_phone, status, review_note, created_at ),
       order_status_history ( id, status, note, created_at )`
    )
    .eq("order_number", orderNumber)
    .eq("customer_phone", phone)
    .maybeSingle();

  if (error) {
    console.error("lookup error", error);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
  if (!order) {
    return NextResponse.json(
      { error: "No order found for that phone number and order number. Check both and try again." },
      { status: 404 }
    );
  }
  return NextResponse.json({ order });
}
