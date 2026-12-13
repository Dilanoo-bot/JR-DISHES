"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/CartProvider";
import { RESTAURANT, formatKes } from "@/lib/business";
import { isValidKenyanPhone, normalizeKenyanPhone, displayPhone } from "@/lib/phone";

type OrderType = "dine_in" | "takeaway" | "delivery";
type Geo = { lat: number; lng: number; label: string };

const TYPES: { id: OrderType; icon: string; title: string; desc: string }[] = [
  { id: "dine_in", icon: "🍽️", title: "Dining In", desc: "Eat at the cafe — tell us your table" },
  { id: "takeaway", icon: "🥡", title: "Takeaway", desc: "Pick up your order yourself" },
  { id: "delivery", icon: "🛵", title: "Delivery", desc: "We bring it to you around New Njiru" },
];

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, clear } = useCart();

  const [orderType, setOrderType] = useState<OrderType>("dine_in");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [tableNumber, setTableNumber] = useState("");
  const [collectionNotes, setCollectionNotes] = useState("");
  const [deliveryLocation, setDeliveryLocation] = useState("");
  const [deliveryEstate, setDeliveryEstate] = useState("");
  const [deliveryBuilding, setDeliveryBuilding] = useState("");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [geo, setGeo] = useState<Geo | null>(null);
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState<{ label: string; lat: number; lng: number }[]>([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [quote, setQuote] = useState<{ distanceMeters: number; distanceKm: number; deliveryFee: number } | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<string>("pay_at_cafe");
  const [payAfterEnabled, setPayAfterEnabled] = useState(false);
  const [darajaEnabled, setDarajaEnabled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then((d) => {
        setPayAfterEnabled(!!d.payAfterDeliveryEnabled);
        setDarajaEnabled(!!d.darajaEnabled);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    // reset payment choice when order type changes
    setPaymentMethod(orderType === "dine_in" ? "pay_at_cafe" : orderType === "takeaway" ? "pay_on_collection" : "mpesa");
    setQuote(null);
  }, [orderType]);

  // Re-quote delivery when coordinates change
  useEffect(() => {
    if (orderType !== "delivery" || !geo) {
      setQuote(null);
      return;
    }
    let cancelled = false;
    setQuoting(true);
    fetch("/api/delivery/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lat: geo.lat, lng: geo.lng }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        if (d.error) {
          setQuote(null);
          setError(`${d.error}`);
        } else {
          setQuote(d);
        }
      })
      .catch(() => !cancelled && setQuote(null))
      .finally(() => !cancelled && setQuoting(false));
    return () => {
      cancelled = true;
    };
  }, [geo, orderType]);

  const deliveryFee = orderType === "delivery" ? quote?.deliveryFee ?? 0 : 0;
  const total = subtotal + deliveryFee;
  const phoneValid = useMemo(() => isValidKenyanPhone(phone), [phone]);

  const useGps = () => {
    setError(null);
    if (!navigator.geolocation) {
      setError("Your browser does not support GPS location. Please search for your location instead.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setGeo({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: `GPS location (±${Math.round(pos.coords.accuracy)} m)`,
        });
      },
      () => {
        setLocating(false);
        setError("Could not read your GPS location. Please allow location access or search your location manually.");
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  const runSearch = async () => {
    if (search.trim().length < 3) return;
    setSearching(true);
    setError(null);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(search.trim())}`);
      const d = await res.json();
      setSearchResults(d.results || []);
      if (d.error) setError(d.error);
      else if ((d.results || []).length === 0) setError("No matching place found. Try adding 'Njiru' or a road name.");
    } catch {
      setError("Location search failed. Try again or use GPS.");
    } finally {
      setSearching(false);
    }
  };

  const submit = async () => {
    setError(null);
    if (!phoneValid) {
      setError("INVALID PHONE NUMBER. Enter a valid Kenyan mobile number, e.g. 0712345678 or +254712345678.");
      return;
    }
    if (orderType === "delivery" && !geo) {
      setError("Please set your delivery location with GPS or search before placing the order.");
      return;
    }
    if (orderType === "delivery" && !quote) {
      setError("Delivery charge has not been calculated yet. Please try setting your location again.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: name,
          customerPhone: normalizeKenyanPhone(phone),
          orderType,
          tableNumber,
          collectionNotes,
          deliveryLocation,
          deliveryEstate,
          deliveryBuilding,
          deliveryNotes,
          deliveryLat: geo?.lat,
          deliveryLng: geo?.lng,
          items: items.map((i) => ({ id: i.id, name: i.name, quantity: i.qty })),
          paymentMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "We could not place your order. Nothing was charged — please try again.");
        setSubmitting(false);
        return;
      }
      sessionStorage.setItem(
        "jrd_last_order",
        JSON.stringify({ orderNumber: data.orderNumber, phone: normalizeKenyanPhone(phone) })
      );
      clear();
      router.push(`/order/${data.orderNumber}`);
    } catch {
      setError("Network problem — we could not reach the kitchen. Please try again.");
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold">Your cart is empty</h1>
        <p className="mt-2 text-stone-600">Add food to your cart before checking out.</p>
        <a href="/menu" className="btn-primary mt-6">Browse the Menu</a>
      </div>
    );
  }

  const paymentOptions =
    orderType === "dine_in"
      ? [{ id: "pay_at_cafe", label: "Pay at the cafe", hint: "Pay cash/M-Pesa at the counter" }, { id: "mpesa", label: "M-Pesa (Till " + RESTAURANT.tillNumber + ")", hint: "Pay now via M-Pesa Buy Goods" }]
      : orderType === "takeaway"
      ? [{ id: "pay_on_collection", label: "Pay when collecting", hint: "Pay at pickup" }, { id: "mpesa", label: "M-Pesa (Till " + RESTAURANT.tillNumber + ")", hint: "Pay now via M-Pesa Buy Goods" }]
      : [{ id: "mpesa", label: "M-Pesa before delivery (Till " + RESTAURANT.tillNumber + ")", hint: "Required before we dispatch" }, ...(payAfterEnabled ? [{ id: "pay_after_delivery", label: "Pay after delivery", hint: "Enabled by JR DISHES" }] : [])];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="font-display text-4xl font-bold">Checkout</h1>
      <p className="mt-1 text-stone-600">
        Step 1: Review items · <span className="font-semibold text-brand-600">Step 2: Your details</span> · Step 3: Payment
      </p>

      {error && <div className="error-text mt-4">{error}</div>}

      <div className="mt-6 grid gap-8 lg:grid-cols-5">
        {/* FORM */}
        <div className="space-y-6 lg:col-span-3">
          {/* Order type */}
          <div className="card p-5">
            <h2 className="mb-3 font-bold">How would you like your order?</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {TYPES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setOrderType(t.id)}
                  className={`rounded-xl border-2 p-4 text-left transition ${orderType === t.id ? "border-brand-500 bg-brand-50" : "border-stone-200 hover:border-brand-300"}`}
                >
                  <div className="text-2xl">{t.icon}</div>
                  <div className="font-bold">{t.title}</div>
                  <div className="text-xs text-stone-500">{t.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Details */}
          <div className="card space-y-4 p-5">
            <h2 className="font-bold">Your details</h2>
            <div>
              <label className="label">Full name *</label>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Jane Wanjiru" />
            </div>
            <div>
              <label className="label">Phone number (M-Pesa) *</label>
              <input
                className={`input ${phone && !phoneValid ? "border-red-400 ring-2 ring-red-200" : ""}`}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0712345678 or +254712345678"
                inputMode="tel"
              />
              {phone && phoneValid && <p className="mt-1 text-xs font-semibold text-green-700">✓ Valid: {displayPhone(normalizeKenyanPhone(phone)!)}</p>}
              {phone && !phoneValid && <p className="mt-1 text-xs font-bold text-red-600">INVALID PHONE NUMBER</p>}
            </div>

            {orderType === "dine_in" && (
              <div>
                <label className="label">Table number *</label>
                <input className="input" value={tableNumber} onChange={(e) => setTableNumber(e.target.value)} placeholder="e.g. Table 4" />
              </div>
            )}
            {orderType === "takeaway" && (
              <div>
                <label className="label">Collection instructions (optional)</label>
                <textarea className="input" rows={2} value={collectionNotes} onChange={(e) => setCollectionNotes(e.target.value)} placeholder="e.g. I will pick up at 1 PM" />
              </div>
            )}
            {orderType === "delivery" && (
              <>
                <div>
                  <label className="label">Delivery location (street / area) *</label>
                  <input className="input" value={deliveryLocation} onChange={(e) => setDeliveryLocation(e.target.value)} placeholder="e.g. Kamakis Road, opposite the petrol station" />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label">Estate or road *</label>
                    <input className="input" value={deliveryEstate} onChange={(e) => setDeliveryEstate(e.target.value)} placeholder="e.g. Kariobangi North" />
                  </div>
                  <div>
                    <label className="label">House / building details</label>
                    <input className="input" value={deliveryBuilding} onChange={(e) => setDeliveryBuilding(e.target.value)} placeholder="e.g. Gate B, 2nd floor" />
                  </div>
                </div>
                <div>
                  <label className="label">Additional delivery instructions (optional)</label>
                  <textarea className="input" rows={2} value={deliveryNotes} onChange={(e) => setDeliveryNotes(e.target.value)} placeholder="e.g. Call when you arrive" />
                </div>

                {/* Location picker */}
                <div className="rounded-xl bg-brand-50 p-4">
                  <h3 className="mb-2 text-sm font-bold">Pin your exact location (for accurate delivery fee)</h3>
                  <div className="flex flex-wrap gap-2">
                    <button onClick={useGps} disabled={locating} className="btn-primary px-4 py-2 text-sm">
                      {locating ? "Locating…" : "📍 Use my current location"}
                    </button>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <input
                      className="input"
                      placeholder="Or search: e.g. Njiru, Dandora, Kangundo Road…"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && runSearch()}
                    />
                    <button onClick={runSearch} disabled={searching} className="btn-secondary px-4 py-2 text-sm">
                      {searching ? "…" : "Search"}
                    </button>
                  </div>
                  {searchResults.length > 0 && (
                    <div className="mt-2 max-h-44 overflow-y-auto rounded-xl bg-white ring-1 ring-stone-200">
                      {searchResults.map((r, idx) => (
                        <button
                          key={idx}
                          className="block w-full border-b border-stone-100 px-3 py-2 text-left text-xs hover:bg-brand-50"
                          onClick={() => {
                            setGeo({ lat: r.lat, lng: r.lng, label: r.label });
                            setDeliveryLocation(r.label.split(",")[0]);
                            setSearchResults([]);
                          }}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>
                  )}
                  {geo && (
                    <div className="mt-3 rounded-xl bg-white p-3 text-xs ring-1 ring-stone-200">
                      <p className="font-bold text-green-700">✓ Location set</p>
                      <p className="mt-0.5 text-stone-600">{geo.label}</p>
                      <p className="text-stone-500">{geo.lat.toFixed(5)}, {geo.lng.toFixed(5)}</p>
                    </div>
                  )}
                  {quoting && <p className="mt-2 text-xs font-semibold text-brand-600">Calculating road distance & delivery fee…</p>}
                  {quote && (
                    <p className="mt-2 text-xs font-semibold text-green-700">
                      ✓ Road distance: {quote.distanceKm} km → Delivery fee {formatKes(quote.deliveryFee)}
                    </p>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Payment */}
          <div className="card p-5">
            <h2 className="mb-3 font-bold">Payment method</h2>
            <div className="space-y-2">
              {paymentOptions.map((p) => (
                <label
                  key={p.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 transition ${paymentMethod === p.id ? "border-brand-500 bg-brand-50" : "border-stone-200"}`}
                >
                  <input
                    type="radio"
                    name="pay"
                    className="mt-1"
                    checked={paymentMethod === p.id}
                    onChange={() => setPaymentMethod(p.id)}
                  />
                  <span>
                    <span className="block font-bold">{p.label}</span>
                    <span className="text-xs text-stone-500">{p.hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* SUMMARY */}
        <div className="lg:col-span-2">
          <div className="card sticky top-24 p-6">
            <h2 className="font-display text-xl font-bold">Order Summary</h2>
            <div className="mt-4 space-y-2 text-sm">
              {items.map((i) => (
                <div key={i.id} className="flex justify-between gap-2">
                  <span className="text-stone-600">{i.name} × {i.qty}</span>
                  <span className="font-semibold">{formatKes(i.price * i.qty)}</span>
                </div>
              ))}
            </div>
            <hr className="my-4 border-stone-200" />
            <div className="flex justify-between text-sm"><span className="text-stone-600">Subtotal</span><span className="font-semibold">{formatKes(subtotal)}</span></div>
            <div className="mt-1 flex justify-between text-sm">
              <span className="text-stone-600">Delivery charge</span>
              <span className="font-semibold">
                {orderType !== "delivery" ? "—" : quoting ? "…" : quote ? formatKes(quote.deliveryFee) : "set location"}
              </span>
            </div>
            {quote && orderType === "delivery" && (
              <p className="mt-1 text-xs text-stone-500">Road distance: {quote.distanceKm} km @ KSh 10 per 100 m</p>
            )}
            <hr className="my-4 border-stone-200" />
            <div className="flex justify-between text-lg">
              <span className="font-bold">Total</span>
              <span className="font-bold text-brand-700">{formatKes(total)}</span>
            </div>
            <button onClick={submit} disabled={submitting} className="btn-primary mt-6 w-full">
              {submitting ? "Placing your order…" : "Place Order"}
            </button>
            <p className="mt-3 text-center text-xs text-stone-500">
              You will receive an order number after placing the order.
              {paymentMethod === "mpesa" && " M-Pesa payment instructions come next."}
              {darajaEnabled && paymentMethod === "mpesa" && " You can also pay via an automatic M-Pesa prompt (STK Push)."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}