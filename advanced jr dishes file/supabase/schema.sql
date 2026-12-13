-- ============================================================
-- JR DISHES — Supabase PostgreSQL schema
-- Run this whole file in: Supabase Dashboard -> SQL Editor -> New query
-- ============================================================
create extension if not exists "pgcrypto";

-- ---------- MENU ----------
create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  sort_order int not null default 0
);

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references categories(id) on delete cascade,
  name text not null,
  description text not null default '',
  price_kes numeric(10,2) not null check (price_kes >= 0),
  image_url text not null default '',
  is_available boolean not null default true,
  sort_order int not null default 0
);

-- ---------- CUSTOMERS ----------
create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  phone text unique not null,          -- normalized: 2547XXXXXXXX
  name text,
  created_at timestamptz not null default now()
);

-- ---------- ORDERS ----------
create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null,
  customer_name text not null,
  customer_phone text not null,        -- normalized: 2547XXXXXXXX
  order_type text not null check (order_type in ('dine_in','takeaway','delivery')),
  table_number text,
  collection_notes text,
  delivery_location text,
  delivery_estate text,
  delivery_building text,
  delivery_notes text,
  delivery_lat float8,
  delivery_lng float8,
  delivery_distance_m integer,         -- real road distance from OSRM
  delivery_fee_kes numeric(10,2) not null default 0,
  subtotal_kes numeric(10,2) not null,
  total_kes numeric(10,2) not null,
  payment_method text not null check (payment_method in ('mpesa','pay_at_cafe','pay_on_collection','pay_after_delivery')),
  payment_status text not null default 'pending'
    check (payment_status in ('not_required','pending','claimed','verified','rejected')),
  status text not null default 'order_received'
    check (status in ('order_received','pending_payment','payment_verified','confirmed','preparing','ready','out_for_delivery','delivered','cancelled')),
  mpesa_checkout_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid references products(id),
  name text not null,
  unit_price numeric(10,2) not null,
  quantity int not null check (quantity > 0),
  line_total numeric(10,2) not null
);

-- ---------- PAYMENTS (customer claims, verified by owner) ----------
create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  transaction_code text not null,
  amount_kes numeric(10,2) not null,
  payer_phone text not null,
  status text not null default 'pending_verification'
    check (status in ('pending_verification','verified','rejected','info_requested')),
  source text not null default 'customer_report' check (source in ('customer_report','daraja_stk')),
  note text,
  review_note text,
  reviewed_at timestamptz,
  reviewed_by text,
  created_at timestamptz not null default now()
);
-- one M-Pesa code can only ever be used once
create unique index if not exists payments_code_unique on payments (lower(transaction_code));

-- ---------- ORDER STATUS HISTORY ----------
create table if not exists order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  status text not null,
  note text,
  created_at timestamptz not null default now()
);

-- ---------- OWNER SETTINGS ----------
create table if not exists settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

insert into settings (key, value) values
  ('pay_after_delivery_enabled', '{"enabled": false}'::jsonb)
on conflict (key) do nothing;

-- ---------- ADMIN AUDIT TRAIL ----------
create table if not exists admin_audit (
  id uuid primary key default gen_random_uuid(),
  actor text not null,
  action text not null,
  detail jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_orders_phone on orders (customer_phone);
create index if not exists idx_orders_status on orders (status);
create index if not exists idx_order_items_order on order_items (order_id);
create index if not exists idx_payments_order on payments (order_id);

-- ============================================================
-- ROW LEVEL SECURITY
-- All sensitive tables are locked down: the anon key can only
-- read the public menu. Every order/payment write and read goes
-- through server API routes using the protected service_role key.
-- ============================================================
alter table categories enable row level security;
alter table products    enable row level security;
alter table customers   enable row level security;
alter table orders      enable row level security;
alter table order_items enable row level security;
alter table payments    enable row level security;
alter table order_status_history enable row level security;
alter table admin_audit enable row level security;

-- Public menu browsing only
create policy "public read categories" on categories for select using (true);
create policy "public read products"   on products   for select using (true);

-- ============================================================
-- SEED MENU (exact JR DISHES menu & prices)
-- ============================================================
insert into categories (slug, name, sort_order) values
  ('main-dishes','Main Dishes',1),
  ('breakfast','Breakfast',2),
  ('snacks-sides','Snacks & Sides',3),
  ('drinks','Drinks',4)
on conflict (slug) do nothing;

insert into products (category_id, name, description, price_kes, image_url, sort_order)
select c.id, v.name, v.descr, v.price, v.img, v.ord
from (values
  ('main-dishes','Ugali Plain','Ugali served plain — a hearty Kenyan classic.',30,'https://images.unsplash.com/photo-1585032226651-759b368d7246?w=600&q=80&auto=format&fit=crop',1),
  ('main-dishes','Ugali Fish','Ugali served with fresh fried fish.',150,'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=600&q=80&auto=format&fit=crop',2),
  ('main-dishes','Ugali Matumbo','Ugali served with tasty matumbo (tripe) stew.',120,'https://images.unsplash.com/photo-1544025162-d76694265947?w=600&q=80&auto=format&fit=crop',3),
  ('main-dishes','Ugali Omena','Ugali served with omena (small silver fish).',100,'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&q=80&auto=format&fit=crop',4),
  ('main-dishes','Ugali Kienyeji Mboga','Ugali served with traditional kienyeji vegetables.',100,'https://images.unsplash.com/photo-1540420773420-3366772f4239?w=600&q=80&auto=format&fit=crop',5),
  ('main-dishes','Ugali Kuku','Ugali served with kuku (chicken) stew.',200,'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=600&q=80&auto=format&fit=crop',6),
  ('main-dishes','Ugali Ndengu','Ugali served with ndengu (green grams) stew.',80,'https://images.unsplash.com/photo-1543339308-43e59d6b73a6?w=600&q=80&auto=format&fit=crop',7),
  ('main-dishes','Chapati Maharagwe','Soft chapati served with maharagwe (beans) curry.',100,'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=600&q=80&auto=format&fit=crop',8),
  ('main-dishes','Fried Chicken Only','Crispy golden fried chicken pieces.',250,'https://images.unsplash.com/photo-1562967914-608f82629710?w=600&q=80&auto=format&fit=crop',9),
  ('main-dishes','Pilau','Aromatic Kenyan pilau rice with spices.',120,'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=600&q=80&auto=format&fit=crop',10),
  ('main-dishes','Rice Plain','Steamed plain rice.',70,'https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?w=600&q=80&auto=format&fit=crop',11),
  ('main-dishes','Rice Ndengu','Rice served with ndengu (green grams) stew.',100,'https://images.unsplash.com/photo-1596797038530-2c10722ba65?w=600&q=80&auto=format&fit=crop',12),
  ('main-dishes','Chapati + Ndengu','Chapati served with ndengu stew.',80,'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600&q=80&auto=format&fit=crop',13),
  ('breakfast','Sausage','Grilled sausage.',50,'https://images.unsplash.com/photo-1521390188846-e2a3a97453a0?w=600&q=80&auto=format&fit=crop',1),
  ('breakfast','Smokie','Hot smokie with kachumbari.',40,'https://images.unsplash.com/photo-1576107232684-1279f390859f?w=600&q=80&auto=format&fit=crop',2),
  ('breakfast','Fried Eggs (2)','Two fried eggs, cooked fresh.',60,'https://images.unsplash.com/photo-1482049016688-2d3e1b311543?w=600&q=80&auto=format&fit=crop',3),
  ('breakfast','Mandazi','Fresh golden mandazi.',5,'https://images.unsplash.com/photo-1600112355360-4b1a542b7e2f?w=600&q=80&auto=format&fit=crop',4),
  ('breakfast','Chapati','Soft layered chapati.',20,'https://images.unsplash.com/photo-1585032226651-759b368d7246?w=600&q=80&auto=format&fit=crop',5),
  ('snacks-sides','Chips (Small)','Small portion of golden fries.',70,'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=600&q=80&auto=format&fit=crop',1),
  ('snacks-sides','Chips (Large)','Large portion of golden fries.',100,'https://images.unsplash.com/photo-1518013431117-eb1465fa5752?w=600&q=80&auto=format&fit=crop',2),
  ('snacks-sides','Chips Masala','Fries tossed in spicy masala sauce.',150,'https://images.unsplash.com/photo-1576107232274-2a9f9b12b5e0?w=600&q=80&auto=format&fit=crop',3),
  ('snacks-sides','Samosa','Crispy vegetable samosa.',10,'https://images.unsplash.com/photo-1601050690597-3a3e5b9e4c1f?w=600&q=80&auto=format&fit=crop',4),
  ('snacks-sides','Beef Samosa','Crispy samosa filled with spiced beef.',30,'https://images.unsplash.com/photo-1615297928064-24977384d0da?w=600&q=80&auto=format&fit=crop',5),
  ('drinks','Tea','Hot Kenyan chai.',20,'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?w=600&q=80&auto=format&fit=crop',1),
  ('drinks','Special Tea','Chai with extra milk, spices and love.',80,'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=600&q=80&auto=format&fit=crop',2),
  ('drinks','Black Coffee','Strong black coffee.',30,'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600&q=80&auto=format&fit=crop',3),
  ('drinks','White Coffee','Coffee with creamy milk.',80,'https://images.unsplash.com/photo-1541167760496-1628856abb77?w=600&q=80&auto=format&fit=crop',4)
) as v(slug,name,descr,price,img,ord)
join categories c on c.slug = v.slug
on conflict do nothing;
