import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { getAdminSupabase } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const denied = requireAdmin(req);
  if (denied) return denied;
  const sb = getAdminSupabase();
  if (!sb) return NextResponse.json({ error: "Database not configured." }, { status: 503 });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || "";
  const q = (searchParams.get("q") || "").trim();

  let query = sb
    .from("orders")
    .select(
      `id, order_number, customer_name, customer_phone, order_type, table_number,
       delivery_location, delivery_estate, delivery_building, delivery_notes,
       collection_notes, delivery_distance_m, delivery_fee_kes, subtotal_kes, total_kes,
       payment_method, payment_status, status, created_at,
       order_items ( id, name, unit_price, quantity, line_total ),
       payments ( id, transaction_code, amount_kes, payer_phone, status, review_note, source, created_at )`
    )
    .order("created_at", { ascending: false })
    .limit(200);

  if (status && status !== "all") query = query.eq("status", status);
  if (q) {
    const like = `%${q.replace(/[%]/g, "")}%`;
    query = query.or(`order_number.ilike.${like},customer_name.ilike.${like},customer_phone.ilike.${like}`);
  }

  const { data, error } = await query;
  if (error) {
    console.error("admin orders error", error);
    return NextResponse.json({ error: "Failed to load orders." }, { status: 500 });
  }
  return NextResponse.json({ orders: data || [] });
}
