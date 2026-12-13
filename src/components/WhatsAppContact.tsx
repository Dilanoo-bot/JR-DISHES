"use client";

import { useState } from "react";
import { RESTAURANT } from "@/lib/business";

/** WhatsApp contact launcher with pre-filled message templates.
 *  The message is only "sent" when the customer presses Send inside WhatsApp itself. */

const TOPICS = [
  { id: "general", label: "General Enquiry" },
  { id: "order", label: "Order Problem" },
  { id: "payment", label: "Payment Problem" },
  { id: "delivery", label: "Delivery Problem" },
  { id: "quality", label: "Food Quality Complaint" },
  { id: "other", label: "Other Issues" },
] as const;

type TopicId = (typeof TOPICS)[number]["id"];

const FIELDS: Record<TopicId, { key: string; label: string; placeholder: string }[]> = {
  general: [],
  other: [{ key: "description", label: "Describe your issue", placeholder: "Tell us how we can help…" }],
  order: [
    { key: "name", label: "Your name", placeholder: "Jane Wanjiru" },
    { key: "orderNumber", label: "Order number", placeholder: "JR-ABC123" },
    { key: "phone", label: "Phone number", placeholder: "0712 345 678" },
    { key: "description", label: "Describe the problem", placeholder: "e.g. I have not received my order…" },
  ],
  payment: [
    { key: "name", label: "Your name", placeholder: "Jane Wanjiru" },
    { key: "orderNumber", label: "Order number", placeholder: "JR-ABC123" },
    { key: "transactionCode", label: "M-Pesa transaction code", placeholder: "QGH7XY92K1" },
    { key: "amount", label: "Amount paid (KSh)", placeholder: "150" },
    { key: "paymentPhone", label: "Phone used to pay", placeholder: "0712 345 678" },
    { key: "description", label: "Describe the issue", placeholder: "e.g. Payment not yet verified…" },
  ],
  delivery: [
    { key: "name", label: "Your name", placeholder: "Jane Wanjiru" },
    { key: "orderNumber", label: "Order number", placeholder: "JR-ABC123" },
    { key: "phone", label: "Phone number", placeholder: "0712 345 678" },
    { key: "description", label: "Describe the problem", placeholder: "e.g. Delivery is late…" },
  ],
  quality: [
    { key: "name", label: "Your name", placeholder: "Jane Wanjiru" },
    { key: "orderNumber", label: "Order number (optional)", placeholder: "JR-ABC123" },
    { key: "description", label: "Describe the issue", placeholder: "Tell us what went wrong…" },
  ],
};

export default function WhatsAppContact({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [topic, setTopic] = useState<TopicId | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});

  const buildMessage = () => {
    if (!topic) return "Hello JR DISHES! I have an enquiry.";
    const label = TOPICS.find((t) => t.id === topic)?.label;
    let msg = `Hello JR DISHES — *${label}*\n`;
    for (const f of FIELDS[topic]) {
      const v = values[f.key]?.trim();
      if (v) msg += `${f.label}: ${v}\n`;
    }
    return msg.trim();
  };

  const openWhatsApp = () => {
    const url = `https://wa.me/${RESTAURANT.whatsapp}?text=${encodeURIComponent(buildMessage())}`;
    window.open(url, "_blank", "noopener");
  };

  if (compact) {
    return (
      <button onClick={() => setOpen(true)} className="btn-whatsapp">
        💬 CONTACT US ON WHATSAPP
      </button>
    );
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn-whatsapp">
        💬 CONTACT US ON WHATSAPP
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-6 shadow-2xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">Contact JR DISHES on WhatsApp</h3>
              <button onClick={() => setOpen(false)} className="rounded-full px-2 text-xl text-stone-500 hover:bg-stone-100">
                ✕
              </button>
            </div>

            {!topic ? (
              <div className="space-y-2">
                {TOPICS.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTopic(t.id)}
                    className="w-full rounded-xl border border-stone-200 px-4 py-3 text-left font-semibold transition hover:border-brand-400 hover:bg-brand-50"
                  >
                    {t.label}
                  </button>
                ))}
                <p className="pt-2 text-center text-xs text-stone-500">
                  WhatsApp opens with your message pre-filled. You review and press Send in WhatsApp.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <button onClick={() => setTopic(null)} className="text-sm font-semibold text-brand-600 hover:underline">
                  ← Change topic
                </button>
                {FIELDS[topic].length === 0 && (
                  <p className="text-sm text-stone-600">Tell us what&apos;s on your mind — WhatsApp will open with a chat to JR DISHES.</p>
                )}
                {FIELDS[topic].map((f) => (
                  <div key={f.key}>
                    <label className="label">{f.label}</label>
                    <input
                      className="input"
                      placeholder={f.placeholder}
                      value={values[f.key] || ""}
                      onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                    />
                  </div>
                ))}
                <div className="rounded-xl bg-stone-50 p-3 text-xs text-stone-600">
                  <strong>Message preview:</strong>
                  <pre className="mt-1 whitespace-pre-wrap font-body">{buildMessage()}</pre>
                </div>
                <button onClick={openWhatsApp} className="btn-whatsapp w-full">
                  Open WhatsApp & Send
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}