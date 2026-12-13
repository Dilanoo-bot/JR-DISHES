import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { getAdminSupabase } from "@/lib/supabase-server";
import { ORDER_STATUSES } from "@/lib/business";

export const dynamic = "force-dynamic";

const LABELS: Record<string, string> = {
  order_received: "Order Received",
  pending_payment: "Pending Payment",
  payment_verified: "Payment Verified",
  confirmed: "Order Confirmed",
  preparing: "Preparing",
  ready: "Ready for Collection",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const denied = requireAdmin(req);
  if (denied) return denied;
  const sb = getAdminSupabase();
  if (!sb) return NextResponse.json({ error: "Database not configured." }, { status: 503 });

  const body = await req.json().catch(() => null);
  const status = String(body?.status || "");
  if (!(ORDER_STATUSES as readonly string[]).includes(status)) {
    return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  }

  const { data: order } = await sb.from("orders").select("id, status").eq("id", params.id).maybeSingle();
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });

  const { error } = await sb
    .from("orders")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", params.id);
  if (error) return NextResponse.json({ error: "Update failed." }, { status: 500 });

  await sb.from("order_status_history").insert({
    order_id: params.id,
    status,
    note: `Owner updated status: ${LABELS[status] || status}`,
  });
  await sb.from("admin_audit").insert({
    actor: "owner",
    action: "order_status_change",
    detail: { order_id: params.id, from: order.status, to: status },
  });

  return NextResponse.json({ ok: true });
}
