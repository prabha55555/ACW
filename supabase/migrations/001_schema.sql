-- Aureson Apparels — schema. Run in Supabase SQL Editor (in order: 001 → 005).
create extension if not exists pgcrypto;

-- ---------- enums ----------
do $$ begin
  create type public.user_role as enum ('customer','admin');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.order_status as enum
    ('pending_payment','paid','processing','shipped','delivered','cancelled','refunded');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.payment_status as enum ('created','paid','failed','refunded');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.enquiry_type as enum ('custom','bulk','contact');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.enquiry_status as enum ('new','contacted','quoted','won','lost');
exception when duplicate_object then null; end $$;

-- ---------- helpers ----------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

-- ---------- profiles (role lives here; never in client-writable metadata) ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  phone text,
  role public.user_role not null default 'customer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists profiles_updated on public.profiles;
create trigger profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-create a customer profile for each new auth user.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, phone)
  values (new.id, new.email,
          nullif(left(coalesce(new.raw_user_meta_data->>'full_name',''),120),''),
          nullif(left(coalesce(new.raw_user_meta_data->>'phone',''),20),''))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- is_admin(): SECURITY DEFINER so policies on profiles don't recurse.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;

-- Block role escalation: only an existing admin, or a privileged DB role
-- (SQL editor / service role, where auth.uid() is null) may change `role`.
create or replace function public.prevent_role_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role then
    if auth.uid() is not null and not public.is_admin() then
      raise exception 'Not allowed to change role';
    end if;
  end if;
  if new.id is distinct from old.id then raise exception 'id is immutable'; end if;
  return new;
end $$;
drop trigger if exists profiles_no_role_change on public.profiles;
create trigger profiles_no_role_change before update on public.profiles
  for each row execute function public.prevent_role_change();

-- ---------- catalogue ----------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null check (char_length(name) between 2 and 160),
  description text,
  category_id uuid references public.categories(id) on delete set null,
  fabric text,
  gsm int check (gsm is null or gsm between 80 and 600),
  sleeve text,
  price numeric(10,2) not null check (price >= 0),
  mrp numeric(10,2) check (mrp is null or mrp >= 0),
  weight_grams int not null default 250 check (weight_grams > 0),
  min_order_qty int not null default 1 check (min_order_qty >= 1),
  made_to_order boolean not null default false,
  image_urls text[] not null default '{}',
  is_active boolean not null default true,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists products_category_idx on public.products(category_id);
create index if not exists products_active_idx on public.products(is_active, is_featured);
drop trigger if exists products_updated on public.products;
create trigger products_updated before update on public.products
  for each row execute function public.set_updated_at();

-- Variants double as inventory: `stock` per size/colour.
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size text not null,
  color text not null,
  sku text unique,
  price_override numeric(10,2) check (price_override is null or price_override >= 0),
  stock int not null default 0 check (stock >= 0),
  created_at timestamptz not null default now(),
  unique (product_id, size, color)
);
create index if not exists variants_product_idx on public.product_variants(product_id);

create table if not exists public.inventory_movements (
  id bigint generated always as identity primary key,
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  delta int not null,
  reason text not null,
  order_id uuid,
  created_at timestamptz not null default now()
);
create index if not exists inv_mov_variant_idx on public.inventory_movements(variant_id);

-- ---------- orders ----------
create sequence if not exists public.order_number_seq start 1001;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default ('AUR-' || nextval('public.order_number_seq')),
  user_id uuid not null references auth.users(id) on delete restrict,
  status public.order_status not null default 'pending_payment',
  subtotal numeric(10,2) not null check (subtotal >= 0),
  shipping numeric(10,2) not null check (shipping >= 0),
  total numeric(10,2) not null check (total >= 0),
  currency text not null default 'INR',
  shipping_address jsonb not null,
  contact_email text,
  contact_phone text,
  courier text,
  tracking_number text,
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_user_idx on public.orders(user_id, created_at desc);
create index if not exists orders_status_idx on public.orders(status, created_at desc);
drop trigger if exists orders_updated on public.orders;
create trigger orders_updated before update on public.orders
  for each row execute function public.set_updated_at();

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null,
  size text not null,
  color text not null,
  unit_price numeric(10,2) not null check (unit_price >= 0),
  quantity int not null check (quantity > 0),
  image_url text
);
create index if not exists order_items_order_idx on public.order_items(order_id);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  razorpay_order_id text not null unique,
  razorpay_payment_id text unique,
  amount_paise bigint not null check (amount_paise > 0),
  currency text not null default 'INR',
  status public.payment_status not null default 'created',
  failure_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists payments_order_idx on public.payments(order_id);
drop trigger if exists payments_updated on public.payments;
create trigger payments_updated before update on public.payments
  for each row execute function public.set_updated_at();

-- Idempotency log for Razorpay webhooks.
create table if not exists public.webhook_events (
  event_id text primary key,
  event_type text not null,
  processed boolean not null default false,
  received_at timestamptz not null default now()
);

-- ---------- enquiries, reviews, settings ----------
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  type public.enquiry_type not null,
  status public.enquiry_status not null default 'new',
  name text not null check (char_length(name) between 2 and 120),
  phone text not null check (char_length(phone) between 7 and 20),
  email text check (email is null or char_length(email) <= 160),
  company text check (company is null or char_length(company) <= 160),
  quantity int check (quantity is null or quantity between 1 and 1000000),
  details jsonb not null default '{}'::jsonb,
  message text check (message is null or char_length(message) <= 4000),
  file_paths text[] not null default '{}',
  user_id uuid references auth.users(id) on delete set null,
  admin_note text,
  created_at timestamptz not null default now()
);
create index if not exists enquiries_status_idx on public.enquiries(status, created_at desc);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  text text,
  rating int check (rating between 1 and 5),
  photo_url text,
  video_url text,
  is_approved boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
drop trigger if exists settings_updated on public.site_settings;
create trigger settings_updated before update on public.site_settings
  for each row execute function public.set_updated_at();

-- ---------- atomic, idempotent payment confirmation (service_role only) ----------
create or replace function public.mark_payment_paid(
  p_rzp_order_id text, p_rzp_payment_id text, p_amount_paise bigint
) returns text
language plpgsql security definer set search_path = public as $$
declare pay public.payments%rowtype; ord public.orders%rowtype;
begin
  select * into pay from public.payments where razorpay_order_id = p_rzp_order_id for update;
  if not found then raise exception 'payment not found'; end if;
  if pay.status = 'paid' then return 'already_paid'; end if;
  if pay.amount_paise <> p_amount_paise then raise exception 'amount mismatch'; end if;

  select * into ord from public.orders where id = pay.order_id for update;
  update public.payments set status='paid', razorpay_payment_id=p_rzp_payment_id, failure_reason=null
    where id = pay.id;
  if ord.status = 'pending_payment' then
    update public.orders set status='paid' where id = ord.id;
    update public.product_variants v
       set stock = greatest(v.stock - oi.quantity, 0)
      from public.order_items oi
      join public.product_variants pv on pv.id = oi.variant_id
      join public.products p on p.id = pv.product_id
     where oi.order_id = ord.id and v.id = oi.variant_id and p.made_to_order = false;
    insert into public.inventory_movements(variant_id, delta, reason, order_id)
      select oi.variant_id, -oi.quantity, 'order_paid', ord.id
        from public.order_items oi where oi.order_id = ord.id and oi.variant_id is not null;
  end if;
  return 'paid';
end $$;

create or replace function public.mark_payment_failed(p_rzp_order_id text, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.payments set status='failed', failure_reason=left(coalesce(p_reason,''),300)
   where razorpay_order_id = p_rzp_order_id and status = 'created';
end $$;

revoke all on function public.mark_payment_paid(text,text,bigint) from public, anon, authenticated;
revoke all on function public.mark_payment_failed(text,text) from public, anon, authenticated;
grant execute on function public.mark_payment_paid(text,text,bigint) to service_role;
grant execute on function public.mark_payment_failed(text,text) to service_role;
