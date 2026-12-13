import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { getAdminSupabase } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

/**
 * Owner decision on a payment claim: verify | reject | request_info.
 * This is the ONLY place payment verification status changes for customer-reported payments.
 */
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const denied = requireAdmin(req);
  if (denied) return denied;
  const sb = getAdminSupabase();
  if (!sb) return NextResponse.json({ error: "Database not configured." }, { status: 503 });

  const body = await req.json().catch(() => null);
  const action = String(body?.action || "");
  const note = String(body?.note || "").trim() || null;
  if (!["verify", "reject", "request_info"].includes(action)) {
    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  }
  if (action !== "verify" && !note) {
    return NextResponse.json({ error: "Please write a short reason/note for the customer." }, { status: 400 });
  }

  const { data: payment } = await sb
    .from("payments")
    .select("id, order_id, status, amount_kes, transaction_code")
    .eq("id", params.id)
    .maybeSingle();
  if (!payment) return NextResponse.json({ error: "Payment not found." }, { status: 404 });

  const now = new Date().toISOString();

  if (action === "verify") {
    await sb.from("payments")
      .update({ status: "verified", review_note: note, reviewed_at: now, reviewed_by: "owner" })
      .eq("id", params.id);
    await sb.from("orders")
      .update({ payment_status: "verified", status: "payment_verified", updated_at: now })
      .eq("id", payment.order_id);
    await sb.from("order_status_history").insert({
      order_id: payment.order_id,
      status: "payment_verified",
      note: `Owner verified M-Pesa payment ${payment.transaction_code} of KSh ${payment.amount_kes}`,
    });
  } else if (action === "reject") {
    await sb.from("payments")
      .update({ status: "rejected", review_note: note, reviewed_at: now, reviewed_by: "owner" })
      .eq("id", params.id);
    await sb.from("orders")
      .update({ payment_status: "rejected", status: "pending_payment", updated_at: now })
      .eq("id", payment.order_id);
    await sb.from("order_status_history").insert({
      order_id: payment.order_id,
      status: "pending_payment",
      note: `Owner rejected payment ${payment.transaction_code}. Reason: ${note}`,
    });
  } else {
    await sb.from("payments")
      .update({ status: "info_requested", review_note: note, reviewed_at: now, reviewed_by: "owner" })
      .eq("id", params.id);
    await sb.from("order_status_history").insert({
      order_id: payment.order_id,
      status: "pending_payment",
      note: `Owner requested more info about payment ${payment.transaction_code}: ${note}`,
    });
  }

  await sb.from("admin_audit").insert({
    actor: "owner",
    action: `payment_${action}`,
    detail: { payment_id: params.id, order_id: payment.order_id, note },
  });

  return NextResponse.json({ ok: true });
}
