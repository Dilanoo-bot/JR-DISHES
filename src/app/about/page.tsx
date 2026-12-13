import Link from "next/link";
import FoodImage from "@/components/FoodImage";
import WhatsAppContact from "@/components/WhatsAppContact";
import { RESTAURANT } from "@/lib/business";

export const metadata = { title: "About Us | JR DISHES" };

export default function AboutPage() {
  const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${RESTAURANT.lat},${RESTAURANT.lng}`;
  const embedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${RESTAURANT.lng - 0.008}%2C${RESTAURANT.lat - 0.006}%2C${RESTAURANT.lng + 0.008}%2C${RESTAURANT.lat + 0.006}&layer=mapnik&marker=${RESTAURANT.lat}%2C${RESTAURANT.lng}`;

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <h1 className="font-display text-4xl font-bold">About JR DISHES</h1>

      <div className="mt-6 grid items-center gap-8 md:grid-cols-2">
        <div>
          <p className="text-stone-700">
            JR DISHES is a welcoming local cafe in <strong>New Njiru, Kenya</strong>, serving honest, freshly
            cooked Kenyan food every day. From a plate of <strong>ugali with kuku</strong> or <strong>matumbo</strong>{" "}
            to aromatic <strong>pilau</strong>, crispy <strong>chips masala</strong> and morning{" "}
            <strong>smokie and mandazi</strong>, everything is prepared hot and served with a smile.
          </p>
          <p className="mt-3 text-stone-700">
            Order online for <strong>dine in, takeaway or delivery</strong> — pay with M-Pesa (Till{" "}
            {RESTAURANT.tillNumber}) or at the counter. Our delivery charge is fair and transparent: it is
            calculated from the real road distance from our kitchen to your door.
          </p>
        </div>
        <FoodImage
          src="https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&q=80&auto=format&fit=crop"
          alt="Inside JR DISHES cafe"
          className="h-64 w-full rounded-2xl object-cover shadow-md"
        />
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        {[
          { icon: "🔥", t: "Always Fresh", d: "Cooked to order, never pre-warmed." },
          { icon: "🤝", t: "Community First", d: "Proudly serving the New Njiru community." },
          { icon: "⚡", t: "Fast Service", d: "Quick prep and prompt delivery." },
        ].map((x) => (
          <div key={x.t} className="card p-5 text-center">
            <div className="text-2xl">{x.icon}</div>
            <h3 className="mt-1 font-bold">{x.t}</h3>
            <p className="text-sm text-stone-600">{x.d}</p>
          </div>
        ))}
      </div>

      <section className="mt-12 grid gap-8 md:grid-cols-2">
        <div>
          <h2 className="font-display text-2xl font-bold">Location &amp; Directions</h2>
          <p className="mt-2 text-sm text-stone-600">
            📍 {RESTAURANT.location} — GPS: {RESTAURANT.lat}, {RESTAURANT.lng}
          </p>
          <div className="mt-4 overflow-hidden rounded-2xl ring-1 ring-black/10">
            <iframe title="JR DISHES location map" src={embedUrl} className="h-72 w-full" loading="lazy" />
          </div>
          <a href={mapsUrl} target="_blank" rel="noreferrer" className="btn-secondary mt-4">
            🧭 Get Directions
          </a>
        </div>
        <div>
          <h2 className="font-display text-2xl font-bold">Opening Hours &amp; Contact</h2>
          <ul className="mt-3 space-y-2 text-sm text-stone-700">
            <li>🕐 <strong>{RESTAURANT.hours}</strong></li>
            <li>💬 WhatsApp: <a className="text-brand-600 underline" href={`https://wa.me/${RESTAURANT.whatsapp}`} target="_blank" rel="noreferrer">{RESTAURANT.whatsappDisplay}</a></li>
            <li>🏦 M-Pesa Till: <strong>{RESTAURANT.tillNumber}</strong></li>
          </ul>
          <div className="mt-5 flex flex-wrap gap-3">
            <WhatsAppContact />
            <Link href="/menu" className="btn-primary">Order Now</Link>
          </div>
        </div>
      </section>
    </div>
  );
}