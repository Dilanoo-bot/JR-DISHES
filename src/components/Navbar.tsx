"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "@/components/CartProvider";
import { RESTAURANT } from "@/lib/business";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/menu", label: "Menu" },
  { href: "/about", label: "About Us" },
  { href: "/history", label: "Order History" },
];

export default function Navbar() {
  const pathname = usePathname();
  const { count } = useCart();
  if (pathname?.startsWith("/admin")) return null;

  return (
    <header className="sticky top-0 z-40 border-b border-brand-100 bg-[#FFF9F2]/95 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-brand-500 text-lg font-bold text-white shadow">
            JR
          </span>
          <span className="font-display text-xl font-bold text-brand-700">JR DISHES</span>
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                pathname === l.href ? "bg-brand-100 text-brand-700" : "text-charcoal hover:bg-brand-50"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <a
            href={`https://wa.me/${RESTAURANT.whatsapp}`}
            target="_blank"
            rel="noreferrer"
            className="hidden rounded-full bg-[#25D366] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:brightness-105 md:inline-flex"
          >
            WhatsApp
          </a>
          <Link
            href="/cart"
            className="relative rounded-full bg-brand-500 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-600"
          >
            🛒 Cart
            {count > 0 && (
              <span className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-charcoal text-[11px] font-bold text-white">
                {count}
              </span>
            )}
          </Link>
        </div>
      </nav>

      {/* Mobile links */}
      <div className="flex gap-1 overflow-x-auto px-3 pb-2 md:hidden">
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${
              pathname === l.href ? "bg-brand-100 text-brand-700" : "bg-white text-charcoal ring-1 ring-stone-200"
            }`}
          >
            {l.label}
          </Link>
        ))}
      </div>
    </header>
  );
}