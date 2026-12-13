# ✅ JR DISHES — Testing Report & Pre-Launch Checklist

## A. Customer-side tests (implemented & covered by code)

| # | Test | Result / where |
|---|---|---|
| 1 | Homepage loads with hero, services, featured dishes, reviews, contact, hours, WhatsApp | `src/app/page.tsx` |
| 2 | About page loads with map, GPS coordinates, directions, hours, WhatsApp | `src/app/about/page.tsx` |
| 3 | All 4 menu categories render (Main Dishes, Breakfast, Snacks & Sides, Drinks) | `src/app/menu/page.tsx` |
| 4 | Menu search filters items | same |
| 5 | Exact menu & prices match the business list (13 main, 5 breakfast, 5 snacks, 4 drinks) | `supabase/schema.sql` seed + `src/lib/menu-data.ts` |
| 6 | Add to cart, quantity +/−, remove, clear, cart counter in navbar | `CartProvider`, `/cart` |
| 7 | Subtotal displayed; delivery fee added at checkout only | `/cart`, `/checkout` |
| 8 | Kenyan phone validation — accepts 07XX, 01XX, +2547/1, 2547/1 formats; normalises to 2547XXXXXXXX | `src/lib/phone.ts` (unit-testable pure function) |
| 9 | Invalid phone → "INVALID PHONE NUMBER", checkout blocked client-side AND rejected server-side (`/api/orders`) | double validation |
| 10 | Delivery: GPS button + manual search (Nominatim) → real road distance via OSRM → fee = ceil(m/100)×10 | `/api/delivery/quote`, `/api/orders` (recomputes server-side) |
| 11 | If routing fails → clear error, customer retries; fee never invented | `/api/delivery/quote` |
| 12 | Unique order number generated (`JR-XXXXXX`), collision-safe retry | `/api/orders` |
| 13 | M-Pesa instructions show Till **3634420**, exact total, order number | `/order/[orderNumber]` |
| 14 | Payment claim: transaction code, amount, paying phone → saved, linked to order, status **PENDING VERIFICATION** | `/api/payments` |
| 15 | Transaction code can only be submitted once (pre-check + DB unique index) | `/api/payments` |
| 16 | Order history persists in Postgres (survives browser/phone changes); unlock = phone + any order number | `/history`, `/api/orders/*` |
| 17 | Order page shows full details, status timeline, payment submissions, owner notes | `/order/[orderNumber]` |
| 18 | WhatsApp buttons open wa.me/254741970716; 6 topics; Payment/Order problems pre-fill structured message; message sent only inside WhatsApp | `WhatsAppContact.tsx` |
| 19 | Order failure → clear error message, no silent failures, no duplicates (items rolled back if insert fails) | `/api/orders` |

## B. Owner-side tests

| # | Test | Where |
|---|---|---|
| 1 | Owner login with password (env `ADMIN_PASSWORD`); wrong password rejected; login refused if password unset | `/api/admin/login` |
| 2 | Dashboard totals: total/new/pending/completed/cancelled orders, pending & verified payments, total verified sales | `/api/admin/stats` |
| 3 | Orders list with search + status filter, order details incl. items, delivery location, payment claims | `/api/admin/orders` |
| 4 | Status updates (all 9 statuses) recorded with history + audit trail | `/api/admin/orders/[id]` |
| 5 | Payment verify / reject / request-info; reject requires reason; customer sees reason and can resubmit | `/api/admin/payments/[id]` |
| 6 | Dashboard auto-refreshes every 15 s (near real-time) | `/admin` |
| 7 | "Pay after delivery" toggle gates that payment option at checkout | `/api/admin/settings` + `/api/config` + `/api/orders` |

## C. Security tests

| # | Control |
|---|---|
| 1 | RLS enabled on **all** tables; anon role can only SELECT categories/products |
| 2 | Customers cannot read others' orders — lookup requires matching phone; admin data only via service-role routes |
| 3 | Customers cannot approve payments — verification endpoint is admin-cookie-guarded only |
| 4 | Admin session = HMAC-signed HttpOnly cookie; server secret never leaves the server |
| 5 | No API secrets in frontend code — service-role & Daraja keys are server-env only; `.env*` git-ignored |
| 6 | Server-side revalidation of: phone, prices, quantities, payment method per order type, delivery distance & fee |
| 7 | Customer claims never auto-verify; only owner action or validated Daraja callback (receipt number) sets `verified` |
| 8 | `admin_audit` records every verification and setting change |

## D. Manual pre-launch checklist (after you deploy)

1. Run `npm run build` locally — must complete with no errors.
2. Run `supabase/schema.sql` in your production Supabase project.
3. On the live site: place a real order of each type (dine-in, takeaway, delivery) using a real phone.
4. Pay KSh 10 to Till 3634420 once, submit the real code, verify it appears as PENDING VERIFICATION.
5. Log in to `/admin`, verify the payment, confirm the order page flips to PAYMENT VERIFIED.
6. Submit the same code again → must be rejected as "already submitted".
7. Try an invalid phone (e.g. `0712`) → blocked.
8. Test GPS delivery quote and a manual search quote → fee changes with distance.
9. Click all WhatsApp buttons on a phone → WhatsApp opens with the right number/message.
10. Change a price in the `products` table → menu + new orders use the new price (old orders keep original prices).
