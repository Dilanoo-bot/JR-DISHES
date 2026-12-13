# 🍽️ JR DISHES — Online Cafe Ordering & Management System

A complete, production-ready food-ordering platform for **JR DISHES**, New Njiru, Kenya.

- **Frontend + Backend:** Next.js 14 (App Router) + Tailwind CSS
- **Database:** Supabase PostgreSQL (with Row Level Security)
- **Payments:** M-Pesa Till **3634420** (manual verification) + optional Daraja STK Push
- **Delivery:** real road-distance routing via OSRM (KSh 10 per 100 m)
- **WhatsApp:** click-to-chat integration to **+254 741 970 716**

---

## 1. What's included

| Area | Details |
|---|---|
| Customer site | Home, About (map & directions), Menu (4 categories, search, photos), Cart, Checkout |
| Ordering | Dine In (table no.) · Takeaway (collection notes) · Delivery (location + auto road-distance fee) |
| Phone validation | Strict Kenyan validation (07/01/+254/254 formats), normalised to `2547XXXXXXXX`, invalid numbers are blocked at checkout **and** re-validated server-side |
| Delivery fees | Server calculates real road distance (OSRM) — `ceil(metres/100) × 10`. Never trusts the browser's numbers |
| Payments | Customer submits M-Pesa code → **PENDING VERIFICATION** → owner verifies/rejects in dashboard. Orders are **never** auto-marked paid from a customer claim |
| Optional STK Push | Safaricom Daraja server-side integration + callback that auto-verifies only *Daraja-confirmed* payments |
| Order history | Passwordless: phone + any one order number unlocks history on that device; all data stored centrally in Postgres |
| WhatsApp | Floating button + 6 contact topics; Payment/Order problems pre-fill a structured message the customer reviews and sends **inside WhatsApp** |
| Owner dashboard | `/admin` — password login, stats, order management (search/filter/status updates), payment verification with audit trail, "pay after delivery" toggle |
| Security | RLS on all tables (public can only read the menu), service-role key only in server routes, signed HttpOnly admin session cookie, prices always recalculated server-side, each M-Pesa code usable only once |

## 2. Project structure

```
jr-dishes/
├── supabase/schema.sql          ← run this in Supabase SQL Editor (tables + RLS + menu seed)
├── src/
│   ├── app/                     ← pages + API routes
│   │   ├── page.tsx             (Home)
│   │   ├── about/               (About + map)
│   │   ├── menu/                (Menu + cart)
│   │   ├── cart/                (Cart)
│   │   ├── checkout/            (Checkout: 3 order types, GPS/search location, delivery fee)
│   │   ├── order/[orderNumber]/ (Confirmation, M-Pesa instructions, payment reporting, tracking)
│   │   ├── history/             (Order history)
│   │   ├── admin/               (Owner dashboard)
│   │   └── api/                 (orders, payments, delivery quote, geocode, menu, config,
│   │                             admin/*, mpesa/stkpush, mpesa/callback)
│   ├── components/              (Navbar, Footer, CartProvider, WhatsApp buttons, FoodImage)
│   └── lib/                     (phone validation, business constants, Supabase, session, Daraja)
├── .env.example                 ← copy to .env.local and fill in
└── package.json
```

## 3. Local setup (10 minutes)

1. **Install Node.js 18.17+** from https://nodejs.org (not currently installed on this PC).
2. **Create a free Supabase project** at https://supabase.com
3. In Supabase → **SQL Editor** → New query → paste the whole of `supabase/schema.sql` → Run.
   This creates all tables, security policies and seeds your exact menu + prices.
4. Copy env file and fill values:
   ```
   cp .env.example .env.local
   ```
   - `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Supabase → Project Settings → API
   - `SUPABASE_SERVICE_ROLE_KEY`: same page (**server-only secret**)
   - `ADMIN_PASSWORD`: pick a strong password for the owner dashboard
   - `ADMIN_SESSION_SECRET`: any long random string (e.g. `openssl rand -hex 32`)
5. Run:
   ```
   npm install
   npm run dev
   ```
6. Open http://localhost:3000 — customer site. Owner dashboard: http://localhost:3000/admin

### Changing menu prices
Owner dashboard → (via Supabase Table Editor or add products) → the website reads prices live
from the `products` table; nothing is hard-coded at order time (the server re-prices every order).

## 4. Deployment (free, public HTTPS)

**Recommended: Vercel (made by the Next.js team)**

1. Push this folder to a GitHub repository.
2. Go to https://vercel.com → **Add New Project** → import the repo.
3. Add all variables from `.env.local` in **Project → Settings → Environment Variables**.
   Set `NEXT_PUBLIC_SITE_URL` to your final URL, e.g. `https://jrdishes.vercel.app`.
4. Deploy. Your site is live on HTTPS at the Vercel URL (or connect a custom domain).

**Netlify also works:** install the Next.js runtime, same env vars, build command `npm run build`.

### Optional: enable automatic M-Pesa STK Push
1. Apply at https://developer.safaricom.co.ke (Daraja app). Use *sandbox* first, then Go Live.
2. Set `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_PASSKEY`, `MPESA_ENV=production`,
   `MPESA_SHORTCODE=3634420`, and `MPESA_CALLBACK_URL=https://YOUR-DOMAIN/api/mpesa/callback`.
3. The "Pay now via M-Pesa" prompt then appears on the order page. Payments confirmed by
   Daraja's callback are auto-verified; everything else still requires the owner's manual verification.

> The manual Till flow (customer pays to 3634420 → submits code → owner verifies) works with
> **no** Daraja credentials at all.

## 5. Security model

- The Supabase anon key can only **read** `categories` and `products` (public menu). All order/payment
  tables have RLS enabled with **no** anon policies — only server routes using the service-role key touch them.
- Customers retrieve orders with phone + order number; the history view additionally requires knowing
  any one order number the first time (per browser).
- Only the owner can change payment verification or order status — done exclusively through
  `/api/admin/*`, which checks a signed HttpOnly session cookie and writes an audit trail (`admin_audit`).
- Order prices, delivery fees and totals are always recalculated on the server.
- A customer-submitted M-Pesa code only sets `payment_status = claimed`. Only the owner's verification
  or a Daraja callback can set it to `verified`.

## 6. Testing report

See [TESTING.md](TESTING.md) for the full functional, security and pre-launch checklist.
