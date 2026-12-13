import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { getAdminSupabase } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request) {
  const denied = requireAdmin(req);
  if (denied) return denied;
  const sb = getAdminSupabase();
  if (!sb) return NextResponse.json({ error: "Database not configured." }, { status: 503 });

  const body = await req.json().catch(() => null);
  const enabled = body?.payAfterDeliveryEnabled;
  if (typeof enabled !== "boolean") {
    return NextResponse.json({ error: "Invalid setting." }, { status: 400 });
  }
  const { error } = await sb
    .from("settings")
    .upsert(
      { key: "pay_after_delivery_enabled", value: { enabled }, updated_at: new Date().toISOString() },
      { onConflict: "key" }
    );
  if (error) return NextResponse.json({ error: "Update failed." }, { status: 500 });
  await sb.from("admin_audit").insert({
    actor: "owner",
    action: "setting_change",
    detail: { pay_after_delivery_enabled: enabled },
  });
  return NextResponse.json({ ok: true });
}
