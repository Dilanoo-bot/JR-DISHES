"use client";

import Link from "next/link";
import FoodImage from "@/components/FoodImage";
import { useCart } from "@/components/CartProvider";
import { formatKes } from "@/lib/business";

export default function CartPage() {
  const { items, subtotal, setQty, remove, clear } = useCart();

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="text-6xl">🛒</div>
        <h1 className="mt-4 font-display text-3xl font-bold">Your cart is empty</h1>
        <p className="mt-2 text-stone-600">Add some delicious food from our menu to get started.</p>
        <Link href="/menu" className="btn-primary mt-6">Browse the Menu</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="font-display text-4xl font-bold">Your Cart</h1>
      <div className="mt-6 space-y-4">
        {items.map((i) => (
          <div key={i.id} className="card flex items-center gap-4 p-4">
            <FoodImage src={i.imageUrl} alt={i.name} className="h-20 w-20 rounded-xl object-cover" />
            <div className="min-w-0 flex-1">
              <h3 className="font-bold">{i.name}</h3>
              <p className="text-sm text-stone-600">{formatKes(i.price)} each</p>
              <div className="mt-2 flex items-center gap-2">
                <button onClick={() => setQty(i.id, i.qty - 1)} className="h-8 w-8 rounded-full bg-brand-100 font-bold text-brand-700 hover:bg-brand-200">−</button>
                <span className="w-8 text-center font-bold">{i.qty}</span>
                <button onClick={() => setQty(i.id, i.qty + 1)} className="h-8 w-8 rounded-full bg-brand-100 font-bold text-brand-700 hover:bg-brand-200">+</button>
              </div>
            </div>
            <div className="text-right">
              <p className="font-bold">{formatKes(i.price * i.qty)}</p>
              <button onClick={() => remove(i.id)} className="mt-2 text-xs font-semibold text-red-600 hover:underline">Remove</button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 card p-6">
        <div className="flex justify-between text-lg">
          <span className="font-semibold">Subtotal</span>
          <span className="font-bold">{formatKes(subtotal)}</span>
        </div>
        <p className="mt-1 text-xs text-stone-500">Delivery charges (if any) are calculated at checkout based on your location.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/checkout" className="btn-primary flex-1 sm:flex-none">Proceed to Checkout →</Link>
          <Link href="/menu" className="btn-secondary">Add more items</Link>
          <button onClick={clear} className="rounded-full px-4 py-3 text-sm font-semibold text-red-600 hover:bg-red-50">Clear cart</button>
        </div>
      </div>
    </div>
  );
}