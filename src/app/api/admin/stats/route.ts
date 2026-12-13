import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { getAdminSupabase } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const denied = requireAdmin(req);
  if (denied) return denied;
  const sb = getAdminSupabase();
  if (!sb) return NextResponse.json({ error: "Database not configured." }, { status: 503 });

  const [ordersAll, paymentsPending, paymentsVerified, settingsRow] = await Promise.all([
    sb.from("orders").select("status, payment_status, total_kes"),
    sb.from("payments").select("id").eq("status", "pending_verification"),
    sb.from("payments").select("id").eq("status", "verified"),
    sb.from("settings").select("value").eq("key", "pay_after_delivery_enabled").maybeSingle(),
  ]);

  const orders = ordersAll.data || [];
  const count = (s: string) => orders.filter((o) => o.status === s).length;
  const verifiedSales = orders
    .filter((o) => o.payment_status === "verified")
    .reduce((s, o) => s + Number(o.total_kes), 0);

  return NextResponse.json({
    stats: {
      totalOrders: orders.length,
      newOrders: count("order_received") + count("pending_payment"),
      pendingOrders: orders.filter((o) =>
        ["order_received", "pending_payment", "payment_verified", "confirmed", "preparing", "ready", "out_for_delivery"].includes(o.status)
      ).length,
      completedOrders: count("delivered"),
      cancelledOrders: count("cancelled"),
      pendingPayments: (paymentsPending.data || []).length,
      verifiedPayments: (paymentsVerified.data || []).length,
      verifiedSales: Math.round(verifiedSales * 100) / 100,
    },
    settings: {
      payAfterDeliveryEnabled: settingsRow.data?.value?.enabled === true,
    },
  });
}
