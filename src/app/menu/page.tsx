"use client";

import { useEffect, useMemo, useState } from "react";
import { useCart } from "@/components/CartProvider";
import FoodImage from "@/components/FoodImage";
import { formatKes } from "@/lib/business";
import { CATEGORIES, type MenuItem } from "@/lib/menu-data";

export default function MenuPage() {
  const { add } = useCart();
  const [items, setItems] = useState<MenuItem[]>([]);
  const [cat, setCat] = useState("all");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [added, setAdded] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/menu")
      .then((r) => r.json())
      .then((d) => setItems(d.items || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    let list = items;
    if (cat !== "all") list = list.filter((i) => i.categorySlug === cat);
    if (q.trim()) {
      const needle = q.trim().toLowerCase();
      list = list.filter((i) => i.name.toLowerCase().includes(needle) || i.description.toLowerCase().includes(needle));
    }
    return list;
  }, [items, cat, q]);

  const handleAdd = (m: MenuItem) => {
    add({ id: m.id, name: m.name, price: m.price, imageUrl: m.imageUrl });
    setAdded(m.id);
    setTimeout(() => setAdded(null), 1200);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-4xl font-bold">Our Menu</h1>
      <p className="mt-1 text-stone-600">Fresh Kenyan favourites, made to order. Prices in Kenyan Shillings.</p>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          className="input sm:max-w-xs"
          placeholder="🔍 Search the menu… e.g. ugali, chips, tea"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setCat("all")}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${cat === "all" ? "bg-brand-500 text-white" : "bg-white ring-1 ring-stone-200 hover:bg-brand-50"}`}
          >
            All
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c.slug}
              onClick={() => setCat(c.slug)}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${cat === c.slug ? "bg-brand-500 text-white" : "bg-white ring-1 ring-stone-200 hover:bg-brand-50"}`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-72 animate-pulse rounded-2xl bg-stone-200/60" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <p className="mt-10 rounded-xl bg-white p-8 text-center text-stone-500 ring-1 ring-stone-200">
          No dishes match your search. Try a different word.
        </p>
      ) : (
        CATEGORIES.filter((c) => cat === "all" || c.slug === cat).map((c) => {
          const catItems = filtered.filter((i) => i.categorySlug === c.slug);
          if (catItems.length === 0) return null;
          return (
            <section key={c.slug} className="mt-10">
              <h2 className="font-display text-2xl font-bold text-brand-700">{c.name}</h2>
              <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {catItems.map((m) => (
                  <div key={m.id} className="card overflow-hidden">
                    <FoodImage src={m.imageUrl} alt={m.name} className="h-44 w-full object-cover" />
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-bold leading-snug">{m.name}</h3>
                        <span className="whitespace-nowrap rounded-full bg-brand-100 px-3 py-1 text-sm font-bold text-brand-700">
                          {formatKes(m.price)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-stone-600">{m.description}</p>
                      <button
                        onClick={() => handleAdd(m)}
                        disabled={!m.isAvailable}
                        className={`mt-3 w-full ${added === m.id ? "btn-secondary" : "btn-primary"}`}
                      >
                        {added === m.id ? "✓ Added to cart" : "Add to Cart"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}