import { NextResponse } from "next/server";
import { darajaConfigured } from "@/lib/mpesa";
import { getAdminSupabase } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function GET() {
  let payAfterDeliveryEnabled = false;
  const sb = getAdminSupabase();
  if (sb) {
    const { data } = await sb.from("settings").select("value").eq("key", "pay_after_delivery_enabled").maybeSingle();
    payAfterDeliveryEnabled = data?.value?.enabled === true;
  }
  return NextResponse.json({
    darajaEnabled: darajaConfigured(),
    payAfterDeliveryEnabled,
  });
}
