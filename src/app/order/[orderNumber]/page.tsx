"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import WhatsAppContact from "@/components/WhatsAppContact";
import { RESTAURANT, STATUS_LABELS, PAYMENT_STATUS_LABELS, formatKes } from "@/lib/business";

type Order = {
  order_number: string;
  customer_name: string;
  customer_phone: string;
  order_type: string;
  table_number: string | null;
  collection_notes: string | null;
  delivery_location: string | null;
  delivery_estate: string | null;
  delivery_building: string | null;
  delivery_notes: string | null;
  delivery_distance_m: number | null;
  delivery_fee_kes: number;
  subtotal_kes: number;
  total_kes: number;
  payment_method: string;
  payment_status: string;
  status: string;
  created_at: string;
  order_items: { id: string; name: string; unit_price: number; quantity: number; line_total: number }[];
  payments: { id: string; transaction_code: string; amount_kes: number; payer_phone: string; status: string; review_note: string | null; created_at: string }[];
  order_status_history: { id: string; status: string; note: string | null; created_at: string }[];
};

const TYPE_LABEL: Record<string, string> = { dine_in: "Dining In", takeaway: "Takeaway", delivery: "Delivery" };
const METHOD_LABEL: Record<string, string> = {
  mpesa: "M-Pesa",
  pay_at_cafe: "Pay at the cafe",
  pay_on_collection: "Pay when collecting",
  pay_after_delivery: "Pay after delivery",
};

const PAYMENT_BADGE: Record<string, string> = {
  not_required: "bg-stone-100 text-stone-700",
  pending: "bg-amber-100 text-amber-800",
  claimed: "bg-blue-100 text-blue-800",
  verified: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
};

export default function OrderPage() {
  const params = useParams();
  const orderNumber = String(params?.orderNumber || "").toUpperCase();

  const [phone, setPhone] = useState<string>("");
  const [phoneInput, setPhoneInput] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // payment claim form
  const [txCode, setTxCode] = useState("");
  const [amount, setAmount] = useState("");
  const [payerPhone, setPayerPhone] = useState("");
  const [claimMsg, setClaimMsg] = useState<string | null>(null);
  const [claimErr, setClaimErr] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);

  const load = useCallback(async (p: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/orders/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: p, orderNumber }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOrder(null);
        setError(data.error || "Could not load this order.");
      } else {
        setOrder(data.order);
      }
    } catch {
      setError("Network problem. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [orderNumber]);

  useEffect(() => {
    const saved = sessionStorage.getItem("jrd_last_order");
    if (saved) {
      try {
        const d = JSON.parse(saved);
        if (d.orderNumber === orderNumber && d.phone) {
          setPhone(d.phone);
          load(d.phone);
          return;
        }
      } catch {}
    }
    setLoading(false);
  }, [orderNumber, load]);

  const submitClaim = async () => {
    setClaimErr(null);
    setClaimMsg(null);
    setClaiming(true);
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderNumber,
          phone,
          transactionCode: txCode,
          amount: Number(amount),
          payerPhone,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setClaimErr(data.error || "Could not submit payment details. Please try again.");
      } else {
        setClaimMsg(data.message);
        setTxCode("");
        setAmount("");
        setPayerPhone("");
        load(phone);
      }
    } catch {
      setClaimErr("Network problem. Please try again.");
    } finally {
      setClaiming(false);
    }
  };

  if (loading) {
    return <div className="mx-auto max-w-3xl px-4 py-20 text-center text-stone-500">Loading your order…</div>;
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <h1 className="font-display text-2xl font-bold">Order {orderNumber}</h1>
        {error && <div className="error-text mt-4">{error}</div>}
        <p className="mt-4 text-sm text-stone-600">Confirm the phone number you used when ordering to open this order.</p>
        <input className="input mt-3" placeholder="0712345678" value={phoneInput} onChange={(e) => setPhoneInput(e.target.value)} />
        <button className="btn-primary mt-3 w-full" onClick={() => { const n = phoneInput.trim(); setPhone(n); load(n); }}>
          Open Order
        </button>
      </div>
    );
  }

  const isMpesa = order.payment_method === "mpesa";
  const rejectedPayment = order.payments.find((p) => p.status === "rejected");
  const activeStatuses = ["order_received", "pending_payment", "payment_verified", "confirmed", "preparing", "ready", "out_for_delivery", "delivered"];
  const currentIdx = activeStatuses.indexOf(order.status);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-brand-600">Thank you, {order.customer_name}!</p>
            <h1 className="font-display text-3xl font-bold">Order {order.order_number}</h1>
            <p className="text-sm text-stone-500">{new Date(order.created_at).toLocaleString("en-KE")}</p>
          </div>
          <span className={`rounded-full px-4 py-1.5 text-sm font-bold ${currentIdx >= 0 && order.status !== "cancelled" ? "bg-brand-100 text-brand-700" : "bg-red-100 text-red-700"}`}>
            {STATUS_LABELS[order.status]}
          </span>
        </div>

        {/* progress */}
        {order.status !== "cancelled" && (
          <ol className="mt-5 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
            {["order_received", "payment_verified", "confirmed", "preparing", "ready", "out_for_delivery", "delivered"].map((s, i) => {
              const idx = activeStatuses.indexOf(s);
              const done = currentIdx >= idx && idx >= 0;
              return (
                <li key={s} className={`rounded-lg px-2 py-2 text-center font-semibold ${done ? "bg-brand-500 text-white" : "bg-stone-100 text-stone-500"}`}>
                  {i + 1}. {STATUS_LABELS[s]}
                </li>
              );
            })}
          </ol>
        )}
      </div>

      {/* ITEMS */}
      <div className="card mt-6 p-6">
        <h2 className="font-bold">Your food</h2>
        <div className="mt-3 space-y-2 text-sm">
          {order.order_items.map((i) => (
            <div key={i.id} className="flex justify-between">
              <span>{i.name} × {i.quantity}</span>
              <span className="font-semibold">{formatKes(i.line_total)}</span>
            </div>
          ))}
        </div>
        <hr className="my-3 border-stone-200" />
        <div className="flex justify-between text-sm"><span>Subtotal</span><span>{formatKes(order.subtotal_kes)}</span></div>
        <div className="mt-1 flex justify-between text-sm"><span>Delivery charge</span><span>{formatKes(order.delivery_fee_kes)}</span></div>
        <div className="mt-2 flex justify-between text-lg font-bold"><span>Total</span><span className="text-brand-700">{formatKes(order.total_kes)}</span></div>
        <div className="mt-3 grid gap-1 text-xs text-stone-600">
          <p>📋 {TYPE_LABEL[order.order_type]} · {METHOD_LABEL[order.payment_method]}</p>
          {order.order_type === "dine_in" && <p>🪑 Table: {order.table_number}</p>}
          {order.order_type === "takeaway" && order.collection_notes && <p>🥡 {order.collection_notes}</p>}
          {order.order_type === "delivery" && (
            <p>🛵 {order.delivery_location}{order.delivery_estate ? `, ${order.delivery_estate}` : ""}{order.delivery_building ? `, ${order.delivery_building}` : ""}
              {order.delivery_distance_m ? ` (${(order.delivery_distance_m / 1000).toFixed(1)} km road distance)` : ""}</p>
          )}
        </div>
      </div>

      {/* MPESA PAYMENT */}
      {isMpesa && (
        <div className="card mt-6 p-6">
          <h2 className="font-bold">M-Pesa Payment</h2>
          <div className="mt-2 flex items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${PAYMENT_BADGE[order.payment_status] || "bg-stone-100"}`}>
              {PAYMENT_STATUS_LABELS[order.payment_status] || order.payment_status}
            </span>
          </div>

          {order.payment_status !== "verified" && (
            <>
              <div className="mt-4 rounded-xl bg-green-50 p-4 text-sm ring-1 ring-green-200">
                <p className="font-bold text-green-800">Pay via M-Pesa (Buy Goods &amp; Services)</p>
                <ol className="mt-2 list-decimal space-y-1 pl-5 text-green-900">
                  <li>Open <strong>M-Pesa</strong> → <strong>Lipa na M-Pesa</strong> → <strong>Buy Goods and Services</strong>.</li>
                  <li>Enter Till Number: <strong className="text-lg">{RESTAURANT.tillNumber}</strong></li>
                  <li>Amount: <strong className="text-lg">{formatKes(order.total_kes)}</strong></li>
                  <li>Enter your M-Pesa PIN and send.</li>
                  <li>Copy the <strong>M-Pesa confirmation code</strong> from the SMS (e.g. QGH7XY92K1) and submit it below.</li>
                </ol>
              </div>

              {order.payment_status === "rejected" && rejectedPayment?.review_note && (
                <div className="error-text mt-4">
                  Your previous payment was rejected by the owner. Reason: {rejectedPayment.review_note}. Please check and resubmit.
                </div>
              )}

              <div className="mt-4 space-y-3">
                <h3 className="text-sm font-bold">Report your payment</h3>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="label">M-Pesa transaction code *</label>
                    <input className="input uppercase" value={txCode} onChange={(e) => setTxCode(e.target.value)} placeholder="QGH7XY92K1" />
                  </div>
                  <div>
                    <label className="label">Amount paid (KSh) *</label>
                    <input className="input" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={String(Math.round(order.total_kes))} />
                  </div>
                  <div>
                    <label className="label">Phone used to pay *</label>
                    <input className="input" inputMode="tel" value={payerPhone} onChange={(e) => setPayerPhone(e.target.value)} placeholder="0712345678" />
                  </div>
                </div>
                {claimErr && <div className="error-text">{claimErr}</div>}
                {claimMsg && <div className="ok-text">{claimMsg}</div>}
                <button onClick={submitClaim} disabled={claiming} className="btn-primary w-full sm:w-auto">
                  {claiming ? "Submitting…" : "Submit Payment Details"}
                </button>
                <p className="text-xs text-stone-500">
                  Your payment is marked <strong>PENDING VERIFICATION</strong> until JR DISHES confirms it. A submitted code is not proof of payment on its own.
                </p>
              </div>
            </>
          )}

          {/* Previous submissions */}
          {order.payments.length > 0 && (
            <div className="mt-4 space-y-2">
              <h3 className="text-sm font-bold">Payment submissions</h3>
              {order.payments.map((p) => (
                <div key={p.id} className="rounded-xl bg-stone-50 p-3 text-xs ring-1 ring-stone-200">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-bold">{p.transaction_code}</span>
                    <span>{formatKes(p.amount_kes)} from {p.payer_phone}</span>
                    <span className={`rounded-full px-2 py-0.5 font-bold ${PAYMENT_BADGE[p.status === "pending_verification" ? "pending" : p.status] || "bg-stone-100"}`}>
                      {p.status.replace("_", " ").toUpperCase()}
                    </span>
                  </div>
                  {p.review_note && <p className="mt-1 text-stone-600">Owner note: {p.review_note}</p>}
                </div>
              ))}
            </div>
          )}

          <div className="mt-4">
            <WhatsAppContact />
          </div>
        </div>
      )}

      {/* HISTORY LOG */}
      <div className="card mt-6 p-6">
        <h2 className="font-bold">Order progress log</h2>
        <ul className="mt-3 space-y-2 text-xs text-stone-600">
          {order.order_status_history.map((h) => (
            <li key={h.id} className="flex gap-2">
              <span className="whitespace-nowrap font-semibold">{new Date(h.created_at).toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" })}</span>
              <span><strong>{STATUS_LABELS[h.status] || h.status}</strong>{h.note ? ` — ${h.note}` : ""}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}