"use client";

import { useEffect, useState } from "react";
import { STATUS_LABELS, PAYMENT_STATUS_LABELS, formatKes } from "@/lib/business";

type OrderSummary = {
  id: string;
  order_number: string;
  created_at: string;
  order_type: string;
  total_kes: number;
  subtotal_kes: number;
  delivery_fee_kes: number;
  payment_method: string;
  payment_status: string;
  status: string;
  order_items: { id: string; name: string; unit_price: number; quantity: number; line_total: number }[];
};

const TYPE_LABEL: Record<string, string> = { dine_in: "Dining In", takeaway: "Takeaway", delivery: "Delivery" };

export default function HistoryPage() {
  const [phone, setPhone] = useState("");
  const [unlockCode, setUnlockCode] = useState("");
  const [stage, setStage] = useState<"enter" | "unlocked">(typeof window !== "undefined" ? "enter" : "enter");
  const [orders, setOrders] = useState<OrderSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  // If this browser previously unlocked a phone, offer it directly.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("jrd_history_phones") || "[]");
      if (Array.isArray(saved) && saved.length > 0) setStage("unlocked");
    } catch {}
  }, []);

  const unlock = async () => {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/orders/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, orderNumber: unlockCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not verify. Check your phone number and any order number.");
        return;
      }
      const saved = JSON.parse(localStorage.getItem("jrd_history_phones") || "[]");
      if (!saved.includes(phone)) saved.push(phone);
      localStorage.setItem("jrd_history_phones", JSON.stringify(saved));
      setStage("unlocked");
      await loadHistory(phone);
    } catch {
      setError("Network problem. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const loadHistory = async (p: string) => {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/orders/history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: p }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Could not load your orders.");
      else setOrders(data.orders || []);
    } catch {
      setError("Network problem. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-4xl font-bold">Order History</h1>
      <p className="mt-1 text-stone-600">
        Your orders are stored safely in our system — they stay available even if you change phones or clear your browser.
      </p>

      {stage === "enter" ? (
        <div className="card mt-6 p-6">
          <h2 className="font-bold">Verify it&apos;s you</h2>
          <p className="mt-1 text-sm text-stone-600">
            Enter the phone number you ordered with, plus <strong>any one of your order numbers</strong> (e.g. JR-ABC123)
            to unlock your history on this device.
          </p>
          <div className="mt-4 space-y-3">
            <input className="input" placeholder="0712345678" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" />
            <input
              className="input uppercase"
              placeholder="Order number, e.g. JR-ABC123"
              value={unlockCode}
              onChange={(e) => setUnlockCode(e.target.value)}
            />
            {error && <div className="error-text">{error}</div>}
            <button onClick={unlock} disabled={busy} className="btn-primary w-full">
              {busy ? "Checking…" : "Unlock My Orders"}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-6 flex gap-2">
            <input className="input" placeholder="0712345678" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" />
            <button onClick={() => loadHistory(phone.trim())} disabled={busy} className="btn-primary px-5 whitespace-nowrap">
              {busy ? "…" : "Load Orders"}
            </button>
          </div>
          {error && <div className="error-text mt-4">{error}</div>}

          {orders === null ? (
            <p className="mt-6 text-sm text-stone-500">Enter your phone number above to load your orders.</p>
          ) : orders.length === 0 ? (
            <p className="mt-6 rounded-xl bg-white p-8 text-center text-stone-500 ring-1 ring-stone-200">
              No orders found for this number yet.
            </p>
          ) : (
            <div className="mt-6 space-y-4">
              {orders.map((o) => (
                <div key={o.id} className="card p-5">
                  <button className="flex w-full flex-wrap items-center justify-between gap-2 text-left" onClick={() => setOpenId(openId === o.id ? null : o.id)}>
                    <div>
                      <p className="font-display text-lg font-bold">{o.order_number}</p>
                      <p className="text-xs text-stone-500">
                        {new Date(o.created_at).toLocaleString("en-KE")} · {TYPE_LABEL[o.order_type]}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">{formatKes(o.total_kes)}</p>
                      <p className="mt-0.5 text-xs font-semibold text-brand-600">{STATUS_LABELS[o.status]}</p>
                      <p className="text-[11px] text-stone-500">{PAYMENT_STATUS_LABELS[o.payment_status] || o.payment_status}</p>
                    </div>
                  </button>
                  {openId === o.id && (
                    <div className="mt-4 border-t border-stone-100 pt-3 text-sm">
                      {o.order_items.map((i) => (
                        <div key={i.id} className="flex justify-between">
                          <span className="text-stone-600">{i.name} × {i.quantity}</span>
                          <span>{formatKes(i.line_total)}</span>
                        </div>
                      ))}
                      <hr className="my-2 border-stone-100" />
                      <div className="flex justify-between text-xs text-stone-600"><span>Subtotal</span><span>{formatKes(o.subtotal_kes)}</span></div>
                      <div className="flex justify-between text-xs text-stone-600"><span>Delivery</span><span>{formatKes(o.delivery_fee_kes)}</span></div>
                      <div className="mt-1 flex justify-between font-bold"><span>Total</span><span>{formatKes(o.total_kes)}</span></div>
                      <a href={`/order/${o.order_number}`} className="btn-secondary mt-3 w-full py-2 text-sm">Open full order details & payment status →</a>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}