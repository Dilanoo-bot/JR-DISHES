"use client";

import { useCallback, useEffect, useState } from "react";
import { STATUS_LABELS, formatKes } from "@/lib/business";

type Order = any;
type Payment = any;

const STATUSES = [
  "order_received", "pending_payment", "payment_verified", "confirmed",
  "preparing", "ready", "out_for_delivery", "delivered", "cancelled",
];

export default function AdminPage() {
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [loginErr, setLoginErr] = useState<string | null>(null);
  const [tab, setTab] = useState<"dashboard" | "orders" | "payments" | "settings">("dashboard");
  const [stats, setStats] = useState<any>(null);
  const [settings, setSettings] = useState<any>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [filter, setFilter] = useState("all");
  const [payFilter, setPayFilter] = useState("pending");
  const [q, setQ] = useState("");
  const [openOrder, setOpenOrder] = useState<string | null>(null);
  const [actionNote, setActionNote] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const s = await fetch("/api/admin/stats").then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (!s) {
      setLoggedIn(false);
      return;
    }
    setLoggedIn(true);
    setStats(s.stats);
    setSettings(s.settings);
    const [o, p] = await Promise.all([
      fetch(`/api/admin/orders?status=${filter}&q=${encodeURIComponent(q)}`).then((r) => (r.ok ? r.json() : { orders: [] })),
      fetch(`/api/admin/payments?filter=${payFilter}`).then((r) => (r.ok ? r.json() : { payments: [] })),
    ]);
    setOrders(o.orders || []);
    setPayments(p.payments || []);
  }, [filter, q, payFilter]);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 15000); // near-real-time dashboard updates
    return () => clearInterval(t);
  }, [refresh]);

  const login = async () => {
    setLoginErr(null);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      setLoggedIn(true);
      refresh();
    } else {
      const d = await res.json().catch(() => ({}));
      setLoginErr(d.error || "Login failed.");
    }
  };

  const logout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    setLoggedIn(false);
    setPassword("");
  };

  const setOrderStatus = async (id: string, status: string) => {
    await fetch(`/api/admin/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setMsg(`Order status updated to “${STATUS_LABELS[status]}”.`);
    refresh();
  };

  const reviewPayment = async (id: string, action: "verify" | "reject" | "request_info") => {
    const note = actionNote[id]?.trim() || "";
    if (action !== "verify" && !note) {
      setMsg("Please write a note/reason first.");
      return;
    }
    await fetch(`/api/admin/payments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, note }),
    });
    setActionNote((a) => ({ ...a, [id]: "" }));
    setMsg(action === "verify" ? "Payment verified ✔" : action === "reject" ? "Payment rejected." : "Info requested from customer.");
    refresh();
  };

  const togglePayAfterDelivery = async () => {
    await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payAfterDeliveryEnabled: !settings.payAfterDeliveryEnabled }),
    });
    refresh();
  };

  if (loggedIn === null) {
    return <div className="grid min-h-[60vh] place-items-center text-stone-500">Loading…</div>;
  }

  if (!loggedIn) {
    return (
      <div className="mx-auto max-w-sm px-4 py-20">
        <h1 className="text-center font-display text-3xl font-bold">JR DISHES Owner</h1>
        <p className="mt-1 text-center text-sm text-stone-500">Private dashboard — authorised staff only.</p>
        <div className="card mt-6 p-6">
          <label className="label">Admin password</label>
          <input
            type="password"
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && login()}
          />
          {loginErr && <div className="error-text mt-3">{loginErr}</div>}
          <button onClick={login} className="btn-primary mt-4 w-full">Sign In</button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold">Owner Dashboard</h1>
        <button onClick={logout} className="rounded-full bg-stone-200 px-4 py-2 text-sm font-semibold hover:bg-stone-300">Sign out</button>
      </div>
      {msg && <div className="ok-text mt-3">{msg}</div>}

      <div className="mt-4 flex flex-wrap gap-2">
        {(["dashboard", "orders", "payments", "settings"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${tab === t ? "bg-brand-500 text-white" : "bg-white ring-1 ring-stone-200"}`}
          >
            {t === "payments" ? `Payments${stats ? ` (${stats.pendingPayments} pending)` : ""}` : t}
          </button>
        ))}
      </div>

      {/* DASHBOARD */}
      {tab === "dashboard" && stats && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Total orders", stats.totalOrders],
            ["New orders", stats.newOrders],
            ["Pending orders", stats.pendingOrders],
            ["Completed orders", stats.completedOrders],
            ["Cancelled orders", stats.cancelledOrders],
            ["Pending payments", stats.pendingPayments],
            ["Verified payments", stats.verifiedPayments],
            ["Total verified sales", formatKes(stats.verifiedSales)],
          ].map(([label, value]) => (
            <div key={label as string} className="card p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">{label}</p>
              <p className="mt-1 font-display text-2xl font-bold text-brand-700">{value}</p>
            </div>
          ))}
        </div>
      )}

      {/* ORDERS */}
      {tab === "orders" && (
        <div className="mt-6">
          <div className="flex flex-wrap gap-2">
            <input className="input max-w-xs" placeholder="Search order no / name / phone" value={q} onChange={(e) => setQ(e.target.value)} />
            <select className="input max-w-[200px]" value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">All statuses</option>
              {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
            </select>
          </div>
          <div className="mt-4 space-y-3">
            {orders.length === 0 && <p className="text-sm text-stone-500">No orders match.</p>}
            {orders.map((o) => (
              <div key={o.id} className="card p-4">
                <button className="flex w-full flex-wrap items-center justify-between gap-2 text-left" onClick={() => setOpenOrder(openOrder === o.id ? null : o.id)}>
                  <div>
                    <p className="font-bold">{o.order_number} — {o.customer_name}</p>
                    <p className="text-xs text-stone-500">
                      {new Date(o.created_at).toLocaleString("en-KE")} · {o.customer_phone} · {o.order_type}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{formatKes(o.total_kes)}</p>
                    <p className="text-xs font-semibold text-brand-600">{STATUS_LABELS[o.status]} · {o.payment_status}</p>
                  </div>
                </button>

                {openOrder === o.id && (
                  <div className="mt-4 border-t border-stone-100 pt-3 text-sm">
                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <h4 className="font-bold">Items</h4>
                        {(o.order_items || []).map((i: any) => (
                          <div key={i.id} className="flex justify-between">
                            <span>{i.name} × {i.quantity}</span>
                            <span>{formatKes(i.line_total)}</span>
                          </div>
                        ))}
                        <p className="mt-2 text-xs text-stone-600">
                          Subtotal {formatKes(o.subtotal_kes)} + Delivery {formatKes(o.delivery_fee_kes)} = <strong>{formatKes(o.total_kes)}</strong>
                        </p>
                      </div>
                      <div>
                        <h4 className="font-bold">Details</h4>
                        <p className="text-xs text-stone-600">
                          {o.order_type === "dine_in" && `Table: ${o.table_number}`}
                          {o.order_type === "takeaway" && `Collection: ${o.collection_notes || "—"}`}
                          {o.order_type === "delivery" && (
                            <>📍 {o.delivery_location}
                              {o.delivery_estate ? `, ${o.delivery_estate}` : ""}
                              {o.delivery_building ? `, ${o.delivery_building}` : ""}
                              {o.delivery_distance_m ? ` (${(o.delivery_distance_m / 1000).toFixed(1)} km)` : ""}
                              {o.delivery_notes ? ` — “${o.delivery_notes}”` : ""}</>
                          )}
                        </p>
                        {(o.payments || []).length > 0 && (
                          <div className="mt-2">
                            <h4 className="font-bold">Payment claims</h4>
                            {o.payments.map((p: any) => (
                              <p key={p.id} className="text-xs text-stone-600">
                                <span className="font-mono font-bold">{p.transaction_code}</span> · {formatKes(p.amount_kes)} · {p.payer_phone} · <strong>{p.status}</strong>{p.review_note ? ` (${p.review_note})` : ""}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <label className="text-xs font-bold">Update status:</label>
                      <select
                        className="input max-w-[220px] py-2"
                        value={o.status}
                        onChange={(e) => setOrderStatus(o.id, e.target.value)}
                      >
                        {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                      </select>
                      <a
                        className="rounded-full bg-[#25D366] px-4 py-2 text-xs font-bold text-white"
                        href={`https://wa.me/${o.customer_phone}?text=${encodeURIComponent(
                          `Hello ${o.customer_name}, your JR DISHES order ${o.order_number} has been updated.`
                        )}`}
                        target="_blank" rel="noreferrer"
                      >
                        WhatsApp customer
                      </a>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PAYMENTS */}
      {tab === "payments" && (
        <div className="mt-6">
          <div className="flex gap-2">
            {["pending", "verified", "rejected", "info_requested", "all"].map((f) => (
              <button
                key={f}
                onClick={() => setPayFilter(f)}
                className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${payFilter === f ? "bg-brand-500 text-white" : "bg-white ring-1 ring-stone-200"}`}
              >
                {f.replace("_", " ")}
              </button>
            ))}
          </div>
          <div className="mt-4 space-y-3">
            {payments.length === 0 && <p className="text-sm text-stone-500">Nothing here.</p>}
            {payments.map((p) => (
              <div key={p.id} className="card p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-bold">
                      {p.orders?.order_number} — {p.orders?.customer_name}{" "}
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold uppercase text-amber-800">{p.status.replace(/_/g, " ")}</span>
                    </p>
                    <p className="text-xs text-stone-500">
                      Code: <span className="font-mono font-bold">{p.transaction_code}</span> · Claimed: <strong>{formatKes(p.amount_kes)}</strong> · From: {p.payer_phone} · Order total: {formatKes(p.orders?.total_kes)} · Source: {p.source}
                    </p>
                    {p.review_note && <p className="text-xs text-stone-600">Note: {p.review_note}</p>}
                  </div>
                  {p.status === "pending_verification" && (
                    <div className="flex gap-2">
                      <button onClick={() => reviewPayment(p.id, "verify")} className="rounded-full bg-green-600 px-4 py-2 text-xs font-bold text-white hover:bg-green-700">✓ Verify</button>
                      <button onClick={() => reviewPayment(p.id, "reject")} className="rounded-full bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700">✕ Reject</button>
                      <button onClick={() => reviewPayment(p.id, "request_info")} className="rounded-full bg-stone-700 px-4 py-2 text-xs font-bold text-white hover:bg-stone-800">? Info</button>
                    </div>
                  )}
                </div>
                {p.status === "pending_verification" && (
                  <input
                    className="input mt-2 py-2 text-xs"
                    placeholder="Note to customer (required for reject / request info)"
                    value={actionNote[p.id] || ""}
                    onChange={(e) => setActionNote((a) => ({ ...a, [p.id]: e.target.value }))}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SETTINGS */}
      {tab === "settings" && settings && (
        <div className="card mt-6 p-6">
          <h3 className="font-bold">Allow “Pay after delivery” for delivery orders</h3>
          <p className="mt-1 text-sm text-stone-600">
            When off, delivery customers must pay via M-Pesa before delivery. Currently:{" "}
            <strong>{settings.payAfterDeliveryEnabled ? "ENABLED" : "DISABLED"}</strong>
          </p>
          <button onClick={togglePayAfterDelivery} className="btn-primary mt-3">
            {settings.payAfterDeliveryEnabled ? "Disable pay-after-delivery" : "Enable pay-after-delivery"}
          </button>
        </div>
      )}
    </div>
  );
}