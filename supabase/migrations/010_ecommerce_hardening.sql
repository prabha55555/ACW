-- 010: production hardening. Run after 009. Safe to re-run.
--   1. Admins can edit only status / courier / tracking / note on an order from the browser (not totals, owner, invoice).
--   2. Stock follows the order status: marking an order paid takes stock, cancelling or refunding puts it back.
--   3. Payment confirmation: late payments on expired orders are accepted, the coupon limit is enforced under a lock,
--      and anything that needs an admin's attention is written to the order's internal note.
--   4. Refunds made in Razorpay are synced (full refund = order Refunded and stock restored).
--   5. Manual orders awaiting payment no longer take stock.
--   6. Cleanup of unpaid orders and stale stock holds, scheduled with pg_cron every 10 minutes.
--   7. Enquiry upload bucket: no SVG, 5 MB, strict file names.

-- ---------- 0. record of which migrations have run ----------
create table if not exists public.app_migrations (name text primary key, applied_at timestamptz not null default now());
alter table public.app_migrations enable row level security;
drop policy if exists "app_migrations_admin_read" on public.app_migrations;
create policy "app_migrations_admin_read" on public.app_migrations for select using (public.is_admin());
revoke all on public.app_migrations from anon, authenticated;
grant select on public.app_migrations to authenticated;
-- 010 cannot run unless these ran before it (005 is optional sample data, so it is not listed).
insert into public.app_migrations(name) values
  ('001_schema'), ('002_rls'), ('003_storage'), ('004_seed'), ('006_content_offers'), ('007_growth_orders'),
  ('008_product_3d'), ('009_order_status_expired'), ('010_ecommerce_hardening')
on conflict (name) do nothing;

-- ---------- 1. what a browser session may change on an order ----------
revoke update on public.orders from authenticated;
grant update (status, courier, tracking_number, admin_note) on public.orders to authenticated;   -- still gated by the admin-only policy
-- Admin-only tables must not be reachable by anonymous visitors at all (RLS already blocks them; this is a second lock).
revoke all on public.coupons, public.subscribers, public.newsletter_campaigns, public.wishlists from anon;

-- ---------- 2. stock follows the order status ----------
-- Fires when an order moves into a "stock is taken" status without having had its stock deducted yet
-- (for example a manual order that was awaiting payment and an admin marks it paid, or a cancelled order that is reinstated).
-- Online orders paid through Razorpay already set stock_deducted in mark_payment_paid, so they skip this.
create or replace function public.deduct_stock_on_status() returns trigger
language plpgsql security definer set search_path = public as $$
declare r record; stk int;
begin
  if new.status in ('paid','processing','shipped','delivered') and not new.stock_deducted then
    for r in
      select oi.variant_id, sum(oi.quantity)::int as q, bool_or(p.made_to_order) as mto, min(v.product_id::text)::uuid as product_id
        from public.order_items oi
        join public.product_variants v on v.id = oi.variant_id
        join public.products p on p.id = v.product_id
       where oi.order_id = new.id
       group by oi.variant_id order by oi.variant_id
    loop
      select stock into stk from public.product_variants where id = r.variant_id for update;
      if not r.mto then
        if stk < r.q then raise exception 'out_of_stock:%', stk; end if;
        update public.product_variants set stock = stock - r.q where id = r.variant_id;
      end if;
      insert into public.inventory_movements(variant_id, delta, reason, order_id)
        values (r.variant_id, -r.q, 'order_' || new.status::text, new.id);
      update public.products set sold_count = sold_count + r.q where id = r.product_id;
    end loop;
    new.stock_deducted := true;
  end if;
  return new;
end $$;
drop trigger if exists orders_deduct_stock on public.orders;
create trigger orders_deduct_stock before update of status on public.orders
  for each row execute function public.deduct_stock_on_status();

-- ---------- 3. payment confirmation (service role only) ----------
alter table public.payments add column if not exists refunded_paise bigint not null default 0 check (refunded_paise >= 0);

create or replace function public.mark_payment_paid(
  p_rzp_order_id text, p_rzp_payment_id text, p_amount_paise bigint
) returns text
language plpgsql security definer set search_path = public as $$
declare pay public.payments%rowtype; ord public.orders%rowtype; cpn public.coupons%rowtype;
        notes text := ''; short text;
begin
  select * into pay from public.payments where razorpay_order_id = p_rzp_order_id for update;
  if not found then raise exception 'payment not found'; end if;
  if pay.status in ('paid','refunded') then return 'already_paid'; end if;
  if pay.amount_paise <> p_amount_paise then raise exception 'amount mismatch'; end if;

  select * into ord from public.orders where id = pay.order_id for update;
  update public.payments set status = 'paid', razorpay_payment_id = p_rzp_payment_id, failure_reason = null where id = pay.id;

  if ord.status in ('pending_payment', 'expired') then
    -- An expired order can still be paid (slow UPI, webhook retry): accept it, but tell the admin if stock ran short meanwhile.
    select string_agg(format('%s (%s/%s) needed %s, only %s left', oi.product_name, oi.color, oi.size, oi.quantity, v.stock), '; ')
      into short
      from public.order_items oi
      join public.product_variants v on v.id = oi.variant_id
      join public.products p on p.id = v.product_id
     where oi.order_id = ord.id and p.made_to_order = false and v.stock < oi.quantity;
    if short is not null then
      notes := notes || E'\nOVERSOLD: payment received but stock was short: ' || short || '. Refund or restock.';
    end if;

    update public.orders set status = 'paid', stock_deducted = true where id = ord.id;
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
      select * into cpn from public.coupons where code = ord.coupon_code for update;      -- serialises two payments on the same code
      if found then
        if cpn.max_uses is not null and cpn.used_count >= cpn.max_uses then
          notes := notes || E'\nCOUPON LIMIT: ' || cpn.code || ' had already reached its maximum uses when this payment arrived.';
        else
          update public.coupons set used_count = used_count + 1 where id = cpn.id;
        end if;
      end if;
    end if;
    delete from public.stock_reservations where order_id = ord.id;
  elsif ord.status = 'cancelled' then
    notes := notes || E'\nPAID AFTER CANCEL: Razorpay payment ' || p_rzp_payment_id || ' was received for a cancelled order. Refund it or reinstate the order.';
  end if;

  if notes <> '' then
    update public.orders set admin_note = btrim(coalesce(admin_note, '') || notes, E'\n') where id = ord.id;
  end if;
  return 'paid';
end $$;
revoke all on function public.mark_payment_paid(text,text,bigint) from public, anon, authenticated;
grant execute on function public.mark_payment_paid(text,text,bigint) to service_role;

-- ---------- 4. refunds ----------
create table if not exists public.payment_refunds (
  refund_id text primary key,
  payment_id uuid not null references public.payments(id) on delete cascade,
  amount_paise bigint not null check (amount_paise > 0),
  created_at timestamptz not null default now()
);
create index if not exists payment_refunds_payment_idx on public.payment_refunds(payment_id);
alter table public.payment_refunds enable row level security;
drop policy if exists "payment_refunds_admin_read" on public.payment_refunds;
create policy "payment_refunds_admin_read" on public.payment_refunds for select using (public.is_admin());
revoke all on public.payment_refunds from anon, authenticated;
grant select on public.payment_refunds to authenticated;

-- Called when Razorpay reports a processed refund. Idempotent per refund id.
-- A full refund moves the order to Refunded (the existing trigger puts the stock back); a partial refund is noted on the order.
create or replace function public.mark_payment_refunded(p_rzp_payment_id text, p_refund_id text, p_amount_paise bigint)
returns text
language plpgsql security definer set search_path = public as $$
declare pay public.payments%rowtype; ord public.orders%rowtype; total_ref bigint; ins int;
begin
  select * into pay from public.payments where razorpay_payment_id = p_rzp_payment_id for update;
  if not found then raise exception 'payment not found'; end if;
  insert into public.payment_refunds(refund_id, payment_id, amount_paise) values (p_refund_id, pay.id, p_amount_paise)
    on conflict (refund_id) do nothing;
  get diagnostics ins = row_count;
  if ins = 0 then return 'duplicate'; end if;

  total_ref := least(pay.amount_paise, pay.refunded_paise + p_amount_paise);
  update public.payments
     set refunded_paise = total_ref,
         status = case when total_ref >= amount_paise then 'refunded' else status end
   where id = pay.id;
  select * into ord from public.orders where id = pay.order_id for update;

  if total_ref >= pay.amount_paise then
    if ord.status <> 'refunded' then
      update public.orders set status = 'refunded',
             admin_note = btrim(coalesce(admin_note, '') || E'\nRefunded in full via Razorpay (refund ' || p_refund_id || ').', E'\n')
       where id = ord.id;
    end if;
    return 'refunded';
  end if;
  update public.orders
     set admin_note = btrim(coalesce(admin_note, '') || E'\nPartial refund of Rs ' || to_char(p_amount_paise / 100.0, 'FM999999990.00') || ' via Razorpay (refund ' || p_refund_id || ').', E'\n')
   where id = ord.id;
  return 'partial';
end $$;
revoke all on function public.mark_payment_refunded(text,text,bigint) from public, anon, authenticated;
grant execute on function public.mark_payment_refunded(text,text,bigint) to service_role;

-- ---------- 5. manual orders: only paid-type statuses take stock ----------
create or replace function public.create_manual_order(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare oid uuid; onum text; it jsonb; vid uuid; q int; stk int; mto boolean; st public.order_status; takes boolean; pid uuid;
begin
  st := (p->>'status')::public.order_status;
  if st not in ('pending_payment','paid','processing','shipped','delivered') then raise exception 'bad_status'; end if;
  takes := st in ('paid','processing','shipped','delivered');     -- an order awaiting payment holds no stock
  insert into public.orders(user_id, source, payment_method, status, subtotal, shipping, total, discount_total,
                            shipping_address, contact_email, contact_phone, admin_note, stock_deducted)
  values (null, 'manual', p->>'payment_method', st, (p->>'subtotal')::numeric, (p->>'shipping')::numeric, (p->>'total')::numeric,
          coalesce((p->>'discount_total')::numeric, 0), p->'address', nullif(p->>'email',''), nullif(p->>'phone',''),
          nullif(p->>'note',''), takes)
  returning id, order_number into oid, onum;
  for it in select * from jsonb_array_elements(p->'items') loop
    vid := (it->>'variant_id')::uuid; q := (it->>'quantity')::int;
    select v.stock, pr.made_to_order, pr.id into stk, mto, pid
      from public.product_variants v join public.products pr on pr.id = v.product_id
     where v.id = vid for update of v;
    if not found then raise exception 'variant_missing'; end if;
    if takes and not mto and stk < q then raise exception 'out_of_stock:%', stk; end if;
    insert into public.order_items(order_id, variant_id, product_name, size, color, unit_price, list_price, quantity, image_url)
      values (oid, vid, it->>'product_name', it->>'size', it->>'color', (it->>'unit_price')::numeric,
              coalesce((it->>'list_price')::numeric, (it->>'unit_price')::numeric), q, nullif(it->>'image_url',''));
    if takes then
      if not mto then update public.product_variants set stock = stock - q where id = vid; end if;
      insert into public.inventory_movements(variant_id, delta, reason, order_id) values (vid, -q, 'manual_order', oid);
      update public.products set sold_count = sold_count + q where id = pid;
    end if;
  end loop;
  return jsonb_build_object('id', oid, 'order_number', onum);
end $$;
revoke all on function public.create_manual_order(jsonb) from public, anon, authenticated;
grant execute on function public.create_manual_order(jsonb) to service_role;

-- ---------- 6. cleanup of unpaid orders and stale stock holds ----------
create index if not exists orders_pending_created_idx on public.orders(created_at) where status = 'pending_payment';

create or replace function public.cleanup_stale_orders(p_expire_minutes int default 60) returns jsonb
language plpgsql security definer set search_path = public as $$
declare n_exp int; n_res int; n_evt int;
begin
  -- Online orders never paid. The 30-minute stock hold has already stopped counting; this clears them from the admin's work list.
  -- A customer who pays late is still accepted: mark_payment_paid revives an expired order.
  update public.orders
     set status = 'expired',
         admin_note = coalesce(admin_note, 'Auto-expired: not paid within ' || p_expire_minutes || ' minutes.')
   where status = 'pending_payment' and source = 'online'
     and created_at < now() - make_interval(mins => p_expire_minutes);
  get diagnostics n_exp = row_count;

  delete from public.stock_reservations sr
   where sr.expires_at < now()
      or not exists (select 1 from public.orders o where o.id = sr.order_id and o.status = 'pending_payment');
  get diagnostics n_res = row_count;

  delete from public.webhook_events where processed and received_at < now() - interval '90 days';
  get diagnostics n_evt = row_count;

  return jsonb_build_object('expired_orders', n_exp, 'released_holds', n_res, 'pruned_webhook_events', n_evt);
end $$;
revoke all on function public.cleanup_stale_orders(int) from public, anon, authenticated;
grant execute on function public.cleanup_stale_orders(int) to service_role;

-- Schedule it every 10 minutes with pg_cron. If pg_cron is not enabled, this prints a notice and moves on:
-- enable it in Supabase (Integrations -> Cron) and run this block again, or rely on the daily /api/cron-cleanup job.
do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('aureson-cleanup-stale-orders', '*/10 * * * *', 'select public.cleanup_stale_orders()');
  raise notice 'pg_cron job scheduled: aureson-cleanup-stale-orders (every 10 minutes)';
exception when others then
  raise notice 'pg_cron job NOT scheduled (%). Enable pg_cron in Supabase and re-run this block, or rely on the daily /api/cron-cleanup job.', sqlerrm;
end $$;

-- Lets the admin "System status" page show whether the schedule exists (cron.job is not reachable from the API).
create or replace function public.cleanup_job_status() returns jsonb
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  execute $q$select count(*) from cron.job where jobname = 'aureson-cleanup-stale-orders'$q$ into n;
  return jsonb_build_object('scheduled', n > 0);
exception when others then
  return jsonb_build_object('scheduled', false);
end $$;
revoke all on function public.cleanup_job_status() from public, anon, authenticated;
grant execute on function public.cleanup_job_status() to service_role;

-- ---------- 7. enquiry uploads: no SVG (scripts), 5 MB, strict names ----------
update storage.buckets
   set file_size_limit = 5242880,
       allowed_mime_types = array['image/jpeg','image/png','image/webp','application/pdf']
 where id = 'enquiry-uploads';
-- Anonymous visitors may add a file only as incoming/<uuid>.<ext>. No overwrites, no other folders, no odd names.
drop policy if exists "enquiry_uploads_insert" on storage.objects;
create policy "enquiry_uploads_insert" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'enquiry-uploads'
              and (storage.foldername(name))[1] = 'incoming'
              and array_length(storage.foldername(name), 1) = 1
              and name ~* '^incoming/[0-9a-f-]{36}\.[a-z0-9]{1,5}$'
              and name !~* '\.(svg|svgz|html?|xml|js)$');          -- script-capable types stay out even if the MIME check is bypassed
