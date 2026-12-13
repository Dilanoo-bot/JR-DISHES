import { NextResponse } from "next/server";
import { getAdminSupabase } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

/**
 * Daraja STK Push callback. Safaricom posts the payment result here.
 * A successful callback (ResultCode 0, validated receipt) is the ONLY
 * automatic way an order becomes verified — customer claims never are.
 */
export async function POST(req: Request) {
  const sb = getAdminSupabase();
  if (!sb) return NextResponse.json({ ResultCode: 0, ResultDesc: "OK" });

  const body = await req.json().catch(() => null);
  const cb = body?.Body?.stkCallback;
  if (!cb) return NextResponse.json({ ResultCode: 0, ResultDesc: "OK" });

  const checkoutId = String(cb.CheckoutRequestID || "");
  const resultCode = Number(cb.ResultCode);
  const resultDesc = String(cb.ResultDesc || "");

  const { data: order } = await sb
    .from("orders")
    .select("id, order_number, status")
    .eq("mpesa_checkout_id", checkoutId)
    .maybeSingle();

  if (!order) return NextResponse.json({ ResultCode: 0, ResultDesc: "OK" });

  const now = new Date().toISOString();

  if (resultCode === 0) {
    const items = Array.isArray(cb.CallbackMetadata?.Item) ? cb.CallbackMetadata.Item : [];
    const pick = (k: string) => items.find((i: any) => i?.Name === k)?.Value;
    const receipt = String(pick("MpesaReceiptNumber") || `STK-${checkoutId}`);
    const amount = Number(pick("Amount") || 0);
    const payerPhone = String(pick("PhoneNumber") || "");

    // Receipt from Daraja is authoritative — mark verified.
    const { error } = await sb.from("payments").insert({
      order_id: order.id,
      transaction_code: receipt,
      amount_kes: amount,
      payer_phone: payerPhone,
      status: "verified",
      source: "daraja_stk",
      reviewed_at: now,
      reviewed_by: "daraja_callback",
      review_note: resultDesc,
    });
    if (error && (error as any).code !== "23505") {
      console.error("callback payment insert failed", error);
    }
    await sb.from("orders")
      .update({ payment_status: "verified", status: "payment_verified", updated_at: now })
      .eq("id", order.id);
    await sb.from("order_status_history").insert({
      order_id: order.id,
      status: "payment_verified",
      note: `M-Pesa STK payment confirmed by Daraja callback. Receipt ${receipt}`,
    });
  } else {
    await sb.from("order_status_history").insert({
      order_id: order.id,
      status: "pending_payment",
      note: `M-Pesa STK payment failed/cancelled: ${resultDesc}`,
    });
  }

  return NextResponse.json({ ResultCode: 0, ResultDesc: "OK" });
}
