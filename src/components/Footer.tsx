"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { RESTAURANT } from "@/lib/business";

export default function Footer() {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;

  return (
    <footer className="mt-16 bg-charcoal text-stone-200">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-3">
        <div>
          <div className="mb-3 flex items-center gap-2">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-brand-500 font-bold text-white">JR</span>
            <span className="font-display text-xl font-bold text-brand-300">JR DISHES</span>
          </div>
          <p className="text-sm text-stone-400">
            Fresh, hot Kenyan food in New Njiru. Dine in, takeaway or delivery — order online and pay with M-Pesa.
          </p>
        </div>
        <div>
          <h4 className="mb-3 font-semibold text-white">Contact</h4>
          <ul className="space-y-2 text-sm text-stone-300">
            <li>📍 {RESTAURANT.location}</li>
            <li>
              💬{" "}
              <a className="underline hover:text-brand-300" href={`https://wa.me/${RESTAURANT.whatsapp}`} target="_blank" rel="noreferrer">
                {RESTAURANT.whatsappDisplay} (WhatsApp)
              </a>
            </li>
            <li>🕐 {RESTAURANT.hours}</li>
            <li>🏦 M-Pesa Till: <strong>{RESTAURANT.tillNumber}</strong></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 font-semibold text-white">Quick Links</h4>
          <ul className="space-y-2 text-sm">
            <li><Link className="hover:text-brand-300" href="/menu">Menu</Link></li>
            <li><Link className="hover:text-brand-300" href="/cart">Cart & Checkout</Link></li>
            <li><Link className="hover:text-brand-300" href="/history">Order History</Link></li>
            <li><Link className="hover:text-brand-300" href="/about">About Us & Directions</Link></li>
            <li><Link className="hover:text-brand-300" href="/admin">Owner Login</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-stone-500">
        © {new Date().getFullYear()} JR DISHES, New Njiru, Kenya. All rights reserved.
      </div>
    </footer>
  );
}
