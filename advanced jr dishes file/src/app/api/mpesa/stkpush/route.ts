import { NextResponse } from "next/server";
import { getAdminSupabase } from "@/lib/supabase-server";
import { normalizeKenyanPhone } from "@/lib/phone";
import { darajaConfigured, stkPush } from "@/lib/mpesa";

export const dynamic = "force-dynamic";

/** Customer taps "Pay now via M-Pesa (STK Push)" — requires Daraja credentials in env. */
export async function POST(req: Request) {
  if (!darajaConfigured()) {
    return NextResponse.json(
      { error: "Automatic M-Pesa push is not enabled. Please pay to the Till number shown manually." },
      { status: 501 }
    );
  }
  const sb = getAdminSupabase();
  if (!sb) return NextResponse.json({ error: "Database not configured." }, { status: 503 });

  const body = await req.json().catch(() => null);
  const phone = normalizeKenyanPhone(body?.phone);
  const orderNumber = String(body?.orderNumber || "").trim().toUpperCase();
  if (!phone) return NextResponse.json({ error: "INVALID PHONE NUMBER." }, { status: 400 });

  const { data: order } = await sb
    .from("orders")
    .select("id, order_number, total_kes, payment_status")
    .eq("order_number", orderNumber)
    .eq("customer_phone", phone)
    .maybeSingle();
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  if (order.payment_status === "verified") {
    return NextResponse.json({ error: "This order is already paid and verified." }, { status: 400 });
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "";
  const callbackUrl = `${siteUrl.replace(/\/$/, "")}/api/mpesa/callback`;
  if (!callbackUrl.startsWith("https://")) {
    return NextResponse.json(
      { error: "Server is missing a public HTTPS URL (NEXT_PUBLIC_SITE_URL) for M-Pesa callbacks." },
      { status: 503 }
    );
  }

  try {
    const push = await stkPush({
      phone,
      amount: Number(order.total_kes),
      orderNumber: order.order_number,
      callbackUrl,
    });
    await sb.from("orders").update({ mpesa_checkout_id: push.checkoutRequestId }).eq("id", order.id);
    return NextResponse.json({ ok: true, message: "Check your phone and enter your M-Pesa PIN." });
  } catch (e: any) {
    return NextResponse.json(
      { error: e?.message || "M-Pesa request failed. Please pay to the Till number manually." },
      { status: 502 }
    );
  }
}
