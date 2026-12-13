import { NextResponse } from "next/server";
import { getAdminSupabase } from "@/lib/supabase-server";
import { normalizeKenyanPhone } from "@/lib/phone";

export const dynamic = "force-dynamic";

/** Customer reports an M-Pesa payment for an order. NEVER auto-marks the order paid. */
export async function POST(req: Request) {
  const sb = getAdminSupabase();
  if (!sb) return NextResponse.json({ error: "Database not configured." }, { status: 503 });

  const body = await req.json().catch(() => null);
  const phone = normalizeKenyanPhone(body?.phone);
  const payerPhone = normalizeKenyanPhone(body?.payerPhone);
  const orderNumber = String(body?.orderNumber || "").trim().toUpperCase();
  const transactionCode = String(body?.transactionCode || "").trim().toUpperCase();
  const amount = Number(body?.amount);

  if (!phone) {
    return NextResponse.json({ error: "INVALID PHONE NUMBER. Use the number you ordered with." }, { status: 400 });
  }
  if (!/^JR-[A-Z0-9]{4,8}$/.test(orderNumber)) {
    return NextResponse.json({ error: "Enter your order number, e.g. JR-ABC123." }, { status: 400 });
  }
  if (!/^[A-Z0-9]{8,15}$/.test(transactionCode)) {
    return NextResponse.json(
      { error: "INVALID TRANSACTION CODE. M-Pesa codes are 10 letters/digits, e.g. QGH7XY92K1." },
      { status: 400 }
    );
  }
  if (!isFinite(amount) || amount <= 0 || amount > 500000) {
    return NextResponse.json({ error: "Enter the amount you paid in KSh." }, { status: 400 });
  }

  // Only accept claims from the phone that placed the order.
  const { data: order } = await sb
    .from("orders")
    .select("id, order_number, total_kes, payment_method, payment_status, status")
    .eq("order_number", orderNumber)
    .eq("customer_phone", phone)
    .maybeSingle();

  if (!order) {
    return NextResponse.json(
      { error: "Order not found. Confirm the order number and the phone number you ordered with." },
      { status: 404 }
    );
  }
  if (order.payment_method !== "mpesa") {
    return NextResponse.json({ error: "This order was not set to be paid via M-Pesa." }, { status: 400 });
  }
  if (order.payment_status === "verified") {
    return NextResponse.json({ error: "This order has already been paid and verified." }, { status: 400 });
  }

  // A transaction code can only ever be submitted once (DB unique index is the backstop).
  const { data: existing } = await sb
    .from("payments")
    .select("id")
    .ilike("transaction_code", transactionCode)
    .maybeSingle();
  if (existing) {
    return NextResponse.json(
      { error: "This M-Pesa transaction code has already been submitted." },
      { status: 409 }
    );
  }

  const { data: payment, error } = await sb
    .from("payments")
    .insert({
      order_id: order.id,
      transaction_code: transactionCode,
      amount_kes: amount,
      payer_phone: payerPhone || phone,
      status: "pending_verification",
      source: "customer_report",
    })
    .select("id")
    .single();

  if (error || !payment) {
    if ((error as any)?.code === "23505") {
      return NextResponse.json({ error: "This M-Pesa transaction code has already been submitted." }, { status: 409 });
    }
    console.error("payment insert failed", error);
    return NextResponse.json({ error: "Could not save your payment details. Please try again." }, { status: 500 });
  }

  await sb
    .from("orders")
    .update({ payment_status: "claimed", updated_at: new Date().toISOString() })
    .eq("id", order.id);

  await sb.from("order_status_history").insert({
    order_id: order.id,
    status: order.status,
    note: `Customer reported M-Pesa payment ${transactionCode} of KSh ${amount}`,
  });

  return NextResponse.json({
    ok: true,
    message: "Payment details received. The owner will verify your payment shortly. Status: PENDING VERIFICATION.",
  });
}
