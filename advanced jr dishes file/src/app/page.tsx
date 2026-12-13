import Link from "next/link";
import FoodImage from "@/components/FoodImage";
import WhatsAppContact from "@/components/WhatsAppContact";
import { RESTAURANT, formatKes } from "@/lib/business";
import { FALLBACK_MENU } from "@/lib/menu-data";

const HIGHLIGHTS = ["Ugali Kuku", "Pilau", "Chips Masala", "Ugali Matumbo", "Fried Chicken Only", "Special Tea"];

const REVIEWS = [
  { name: "Wanjiku M.", text: "The ugali kuku is the real deal — hot, generous and delivered fast to Njiru. Asante JR DISHES!", stars: 5 },
  { name: "Brian O.", text: "Ordered chips masala and special tea for breakfast. Everything arrived hot. M-Pesa payment was verified in minutes.", stars: 5 },
  { name: "Achieng' N.", text: "Their pilau tastes like home cooking. I order every week and my order history is always there when I need it.", stars: 5 },
  { name: "Mutua K.", text: "Clean, friendly and fair prices. The smokie and mandazi in the morning are unbeatable.", stars: 4 },
];

const SERVICES = [
  { icon: "🍽️", title: "Dine In", text: "Walk in, grab a table and enjoy hot, freshly made Kenyan food." },
  { icon: "🥡", title: "Takeaway", text: "Call in ahead or order online and pick up your food on the go." },
  { icon: "🛵", title: "Delivery", text: "We deliver around New Njiru. Fair delivery charges based on real road distance." },
  { icon: "💳", title: "M-Pesa Payments", text: `Pay conveniently to Till ${RESTAURANT.tillNumber} or pay at the counter.` },
];

export default function HomePage() {
  const featured = FALLBACK_MENU.filter((m) => HIGHLIGHTS.includes(m.name));
  const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${RESTAURANT.lat},${RESTAURANT.lng}`;

  return (
    <div>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <FoodImage
            src="https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1600&q=80&auto=format&fit=crop"
            alt="Delicious Kenyan food at JR DISHES"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-charcoal/90 via-charcoal/70 to-charcoal/30" />
        </div>
        <div className="relative mx-auto max-w-6xl px-4 py-24 md:py-36">
          <div className="max-w-xl animate-fadeUp">
            <p className="mb-2 inline-block rounded-full bg-brand-500 px-4 py-1 text-xs font-bold uppercase tracking-wider text-white">
              New Njiru • Kenya
            </p>
            <h1 className="font-display text-4xl font-bold leading-tight text-white md:text-6xl">
              Hot, Fresh &amp; Truly Kenyan
            </h1>
            <p className="mt-4 text-lg text-stone-200">
              Welcome to <strong>JR DISHES</strong> — ugali, pilau, chapati, chips, smokie and more. Order online,
              pay with M-Pesa, and enjoy dine-in, takeaway or delivery.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/menu" className="btn-primary">🛒 Order Now</Link>
              <Link href="/menu" className="btn-secondary">Explore Our Menu</Link>
            </div>
            <p className="mt-6 text-sm text-stone-300">🕐 Open daily: {RESTAURANT.hours}</p>
          </div>
        </div>
      </section>

      {/* SERVICES */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center font-display text-3xl font-bold">Our Services</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICES.map((s) => (
            <div key={s.title} className="card p-6 text-center">
              <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full bg-brand-50 text-2xl">{s.icon}</div>
              <h3 className="font-bold">{s.title}</h3>
              <p className="mt-1 text-sm text-stone-600">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURED DISHES */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center font-display text-3xl font-bold">Customer Favourites</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((m) => (
              <Link key={m.id} href="/menu" className="card group overflow-hidden">
                <FoodImage src={m.imageUrl} alt={m.name} className="h-48 w-full object-cover transition group-hover:scale-105" />
                <div className="flex items-center justify-between p-4">
                  <h3 className="font-bold">{m.name}</h3>
                  <span className="rounded-full bg-brand-100 px-3 py-1 text-sm font-bold text-brand-700">
                    {formatKes(m.price)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link href="/menu" className="btn-primary">View Full Menu</Link>
          </div>
        </div>
      </section>

      {/* REVIEWS */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center font-display text-3xl font-bold">What Our Customers Say</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {REVIEWS.map((r) => (
            <div key={r.name} className="card p-6">
              <p className="text-amber-500">{"★".repeat(r.stars)}{"☆".repeat(5 - r.stars)}</p>
              <p className="mt-2 text-sm text-stone-700">“{r.text}”</p>
              <p className="mt-3 text-sm font-bold">— {r.name}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CONTACT / HOURS / LOCATION */}
      <section className="bg-brand-50 py-16">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 md:grid-cols-3">
          <div className="card p-6">
            <h3 className="font-display text-xl font-bold">Find Us</h3>
            <p className="mt-2 text-sm text-stone-600">📍 JR DISHES, {RESTAURANT.location}</p>
            <a href={mapsUrl} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm font-semibold text-brand-600 hover:underline">
              Get directions on Google Maps →
            </a>
          </div>
          <div className="card p-6">
            <h3 className="font-display text-xl font-bold">Opening Hours</h3>
            <p className="mt-2 text-sm text-stone-600">Monday – Sunday</p>
            <p className="text-lg font-bold text-brand-700">6:00 AM – 9:00 PM</p>
          </div>
          <div className="card p-6">
            <h3 className="font-display text-xl font-bold">Talk To Us</h3>
            <p className="mt-2 text-sm text-stone-600">WhatsApp: {RESTAURANT.whatsappDisplay}</p>
            <p className="text-sm text-stone-600">M-Pesa Till: {RESTAURANT.tillNumber}</p>
            <div className="mt-4">
              <WhatsAppContact />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}