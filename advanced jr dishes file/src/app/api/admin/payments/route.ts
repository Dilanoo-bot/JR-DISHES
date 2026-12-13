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
  const filter = searchParams.get("filter") || "pending";

  let query = sb
    .from("payments")
    .select(
      `id, transaction_code, amount_kes, payer_phone, status, source, note, review_note,
       reviewed_at, created_at, order_id,
       orders ( order_number, customer_name, customer_phone, total_kes, payment_status, status )`
    )
    .order("created_at", { ascending: false })
    .limit(200);

  if (filter === "pending") query = query.eq("status", "pending_verification");
  else if (filter !== "all") query = query.eq("status", filter);

  const { data, error } = await query;
  if (error) {
    console.error("admin payments error", error);
    return NextResponse.json({ error: "Failed to load payments." }, { status: 500 });
  }
  return NextResponse.json({ payments: data || [] });
}
