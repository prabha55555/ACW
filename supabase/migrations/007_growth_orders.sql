-- 007: stock reservation at checkout, manual (admin-created) orders, GST invoices, wishlist,
-- newsletter, SEO fields and product popularity.
-- Run ONCE in the Supabase SQL editor, after 001-006 (policies and triggers are not re-runnable).

-- ---------- orders: manual orders, invoice numbers, stock bookkeeping ----------
alter table public.orders alter column user_id drop not null;               -- manual orders may have no account
alter table public.orders add column if not exists source text not null default 'online' check (source in ('online','manual'));
alter table public.orders add column if not exists payment_method text;      -- razorpay | cash | upi | bank | cod | other
alter table public.orders add column if not exists invoice_number text unique;
alter table public.orders add column if not exists stock_deducted boolean not null default false;
update public.orders set stock_deducted = true where status in ('paid','processing','shipped','delivered') and source = 'online';
update public.orders set payment_method = 'razorpay' where payment_method is null and source = 'online';

create sequence if not exists public.invoice_seq start 1;
create or replace function public.assign_invoice_number() returns trigger language plpgsql as $$
declare y int; fy text; ist timestamp := (now() at time zone 'Asia/Kolkata');
begin
  if new.invoice_number is null and new.status not in ('pending_payment','cancelled','refunded') then
    y := extract(year from ist)::int;
    if extract(month from ist) < 4 then y := y - 1; end if;       -- Indian financial year starts in April
    fy := lpad((y % 100)::text, 2, '0') || lpad(((y + 1) % 100)::text, 2, '0');
    new.invoice_number := 'AUR/' || fy || '/' || lpad(nextval('public.invoice_seq')::text, 5, '0');
  end if;
  return new;
end $$;
drop trigger if exists orders_invoice on public.orders;
drop trigger if exists orders_invoice on public.orders;
create trigger orders_invoice before insert or update of status on public.orders
  for each row execute function public.assign_invoice_number();
-- give existing paid orders an invoice number, oldest first
do $$ declare r record; begin
  for r in select id from public.orders where invoice_number is null and status not in ('pending_payment','cancelled','refunded') order by created_at loop
    update public.orders set status = status where id = r.id;
  end loop; end $$;

-- Cancel / refund puts stock back (only if it was deducted).
create or replace function public.restore_stock_on_cancel() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status in ('cancelled','refunded') and old.status not in ('cancelled','refunded') and old.stock_deducted then
    update public.product_variants v set stock = v.stock + oi.quantity
      from public.order_items oi
      join public.product_variants pv on pv.id = oi.variant_id
      join public.products p on p.id = pv.product_id
     where oi.order_id = new.id and v.id = oi.variant_id and p.made_to_order = false;
    insert into public.inventory_movements(variant_id, delta, reason, order_id)
      select oi.variant_id, oi.quantity, 'order_cancelled', new.id from public.order_items oi
       where oi.order_id = new.id and oi.variant_id is not null;
    new.stock_deducted := false;
  end if;
  return new;
end $$;
drop trigger if exists orders_restock on public.orders;
drop trigger if exists orders_restock on public.orders;
create trigger orders_restock before update of status on public.orders
  for each row execute function public.restore_stock_on_cancel();

-- ---------- products: SEO fields + popularity ----------
alter table public.products add column if not exists meta_title text;
alter table public.products add column if not exists meta_description text;
alter table public.products add column if not exists sold_count int not null default 0;
update public.products p set sold_count = coalesce((
  select sum(oi.quantity) from public.order_items oi
  join public.product_variants v on v.id = oi.variant_id
  join public.orders o on o.id = oi.order_id
  where v.product_id = p.id and o.status in ('paid','processing','shipped','delivered')), 0);

-- Payment confirmation: now also marks stock as deducted and counts sales for "popular" sorting.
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
  update public.payments set status='paid', razorpay_payment_id=p_rzp_payment_id, failure_reason=null where id = pay.id;
  if ord.status = 'pending_payment' then
    update public.orders set status='paid', stock_deducted = true where id = ord.id;
    update public.product_variants v set stock = greatest(v.stock - oi.quantity, 0)
      from public.order_items oi
      join public.product_variants pv on pv.id = oi.variant_id
      join public.products p on p.id = pv.product_id
     where oi.order_id = ord.id and v.id = oi.variant_id and p.made_to_order = false;
    insert into public.inventory_movements(variant_id, delta, reason, order_id)
      select oi.variant_id, -oi.quantity, 'order_paid', ord.id from public.order_items oi
       where oi.order_id = ord.id and oi.variant_id is not null;
    update public.products pr set sold_count = pr.sold_count + s.q
      from (select pv.product_id, sum(oi.quantity)::int as q from public.order_items oi
              join public.product_variants pv on pv.id = oi.variant_id
             where oi.order_id = ord.id group by pv.product_id) s
     where pr.id = s.product_id;
    if ord.coupon_code is not null then
      update public.coupons set used_count = used_count + 1 where code = ord.coupon_code;
    end if;
    delete from public.stock_reservations where order_id = ord.id;
  end if;
  return 'paid';
end $$;
revoke all on function public.mark_payment_paid(text,text,bigint) from public, anon, authenticated;
grant execute on function public.mark_payment_paid(text,text,bigint) to service_role;

-- ---------- stock reservation while a customer is paying ----------
create table if not exists public.stock_reservations (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  quantity int not null check (quantity > 0),
  expires_at timestamptz not null,
  created_at timestamptz not null default now());
create index if not exists stock_res_variant_idx on public.stock_reservations(variant_id, expires_at);
create index if not exists stock_res_order_idx on public.stock_reservations(order_id);
alter table public.stock_reservations enable row level security;       -- no policies: service role only
revoke all on public.stock_reservations from anon, authenticated;

-- Atomically reserve stock for a pending order. Raises 'out_of_stock:<available>' if any line cannot be covered.
create or replace function public.reserve_stock(p_order uuid, p_user uuid, p_items jsonb, p_minutes int default 30)
returns void language plpgsql security definer set search_path = public as $$
declare r record; avail int; mto boolean;
begin
  delete from public.stock_reservations where expires_at < now() - interval '1 day';
  -- a customer retrying payment does not compete with their own earlier attempt
  if p_user is not null then
    delete from public.stock_reservations sr using public.orders o
     where sr.order_id = o.id and o.user_id = p_user and o.status = 'pending_payment' and sr.order_id <> p_order;
  end if;
  for r in select (e->>'variant_id')::uuid as vid, sum((e->>'quantity')::int)::int as q
             from jsonb_array_elements(p_items) e group by 1 order by 1 loop
    select v.stock, p.made_to_order into avail, mto
      from public.product_variants v join public.products p on p.id = v.product_id
     where v.id = r.vid for update of v;
    if not found then raise exception 'variant_missing'; end if;
    if not mto then
      select avail - coalesce(sum(sr.quantity), 0) into avail
        from public.stock_reservations sr join public.orders o on o.id = sr.order_id
       where sr.variant_id = r.vid and sr.expires_at > now() and o.status = 'pending_payment' and sr.order_id <> p_order;
      if avail < r.q then raise exception 'out_of_stock:%', greatest(avail, 0); end if;
      insert into public.stock_reservations(order_id, variant_id, quantity, expires_at)
        values (p_order, r.vid, r.q, now() + make_interval(mins => p_minutes));
    end if;
  end loop;
end $$;
revoke all on function public.reserve_stock(uuid,uuid,jsonb,int) from public, anon, authenticated;
grant execute on function public.reserve_stock(uuid,uuid,jsonb,int) to service_role;

-- ---------- manual orders (phone / WhatsApp / counter sales), created by admins through a function ----------
create or replace function public.create_manual_order(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare oid uuid; onum text; it jsonb; vid uuid; q int; stk int; mto boolean; st public.order_status;
begin
  st := (p->>'status')::public.order_status;
  insert into public.orders(user_id, source, payment_method, status, subtotal, shipping, total, discount_total,
                            shipping_address, contact_email, contact_phone, admin_note, stock_deducted)
  values (null, 'manual', p->>'payment_method', st, (p->>'subtotal')::numeric, (p->>'shipping')::numeric, (p->>'total')::numeric,
          coalesce((p->>'discount_total')::numeric, 0), p->'address', nullif(p->>'email',''), nullif(p->>'phone',''),
          nullif(p->>'note',''), st not in ('cancelled','refunded'))
  returning id, order_number into oid, onum;
  for it in select * from jsonb_array_elements(p->'items') loop
    vid := (it->>'variant_id')::uuid; q := (it->>'quantity')::int;
    select v.stock, pr.made_to_order into stk, mto from public.product_variants v join public.products pr on pr.id = v.product_id
     where v.id = vid for update of v;
    if not found then raise exception 'variant_missing'; end if;
    if not mto and stk < q then raise exception 'out_of_stock:%', stk; end if;
    insert into public.order_items(order_id, variant_id, product_name, size, color, unit_price, list_price, quantity, image_url)
      values (oid, vid, it->>'product_name', it->>'size', it->>'color', (it->>'unit_price')::numeric,
              coalesce((it->>'list_price')::numeric, (it->>'unit_price')::numeric), q, nullif(it->>'image_url',''));
    if st not in ('cancelled','refunded') then
      if not mto then update public.product_variants set stock = stock - q where id = vid; end if;
      insert into public.inventory_movements(variant_id, delta, reason, order_id) values (vid, -q, 'manual_order', oid);
      update public.products set sold_count = sold_count + q where id = (select product_id from public.product_variants where id = vid);
    end if;
  end loop;
  return jsonb_build_object('id', oid, 'order_number', onum);
end $$;
revoke all on function public.create_manual_order(jsonb) from public, anon, authenticated;
grant execute on function public.create_manual_order(jsonb) to service_role;

-- ---------- wishlist (signed-in customers; guests keep theirs in the browser) ----------
create table if not exists public.wishlists (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id));
alter table public.wishlists enable row level security;
drop policy if exists "wishlist_own_select" on public.wishlists;
create policy "wishlist_own_select" on public.wishlists for select using (user_id = auth.uid());
drop policy if exists "wishlist_own_insert" on public.wishlists;
create policy "wishlist_own_insert" on public.wishlists for insert with check (user_id = auth.uid());
drop policy if exists "wishlist_own_delete" on public.wishlists;
create policy "wishlist_own_delete" on public.wishlists for delete using (user_id = auth.uid());
grant select, insert, delete on public.wishlists to authenticated;

-- ---------- newsletter ----------
create table if not exists public.subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and char_length(email) <= 160),
  source text, is_subscribed boolean not null default false,   -- becomes true after the customer confirms by email (double opt-in)
  confirm_sent_at timestamptz, created_at timestamptz not null default now(), unsubscribed_at timestamptz);
create table if not exists public.newsletter_campaigns (
  id uuid primary key default gen_random_uuid(),
  subject text not null, body text not null, sent_count int not null default 0,
  created_at timestamptz not null default now());
alter table public.subscribers enable row level security;
alter table public.newsletter_campaigns enable row level security;
drop policy if exists "subscribers_admin_all" on public.subscribers;
create policy "subscribers_admin_all" on public.subscribers for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "campaigns_admin_all" on public.newsletter_campaigns;
create policy "campaigns_admin_all" on public.newsletter_campaigns for all using (public.is_admin()) with check (public.is_admin());
grant select, update, delete on public.subscribers to authenticated;      -- gated by admin policy; inserts only via function
grant select, insert, update, delete on public.newsletter_campaigns to authenticated;
