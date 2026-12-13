import { NextResponse } from "next/server";
import { getAdminSupabase } from "@/lib/supabase-server";
import { normalizeKenyanPhone } from "@/lib/phone";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const sb = getAdminSupabase();
  if (!sb) return NextResponse.json({ error: "Database not configured." }, { status: 503 });

  const body = await req.json().catch(() => null);
  const phone = normalizeKenyanPhone(body?.phone);
  if (!phone) {
    return NextResponse.json({ error: "INVALID PHONE NUMBER. Use the number you ordered with." }, { status: 400 });
  }

  const { data: orders, error } = await sb
    .from("orders")
    .select(
      `id, order_number, created_at, order_type, total_kes, delivery_fee_kes, subtotal_kes,
       payment_method, payment_status, status,
       order_items ( id, name, unit_price, quantity, line_total )`
    )
    .eq("customer_phone", phone)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    console.error("history error", error);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }

  return NextResponse.json({ orders: orders || [] });
}
