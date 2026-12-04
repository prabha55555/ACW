-- 006: admin-managed content, banners, videos, offers/coupons, richer product pages, new categories.
-- Run ONCE, after 001-005 (policies are not re-runnable).

-- ---------- categories: body part + image ----------
alter table public.categories add column if not exists body_part text check (body_part in ('upper','lower'));
alter table public.categories add column if not exists image_url text;
alter table public.categories add column if not exists is_active boolean not null default true;

insert into public.categories (slug, name, sort_order, body_part) values
 ('round-neck','Round Neck Tees',1,'upper'),
 ('comfort-tees','Comfort Tees',2,'upper'),
 ('oversize','Oversize Tees',3,'upper'),
 ('polos','Polo T-Shirts',4,'upper'),
 ('dryfit-polos','Dry-fit Polos',5,'upper'),
 ('active','Active Tees',6,'upper'),
 ('tank-tops','Tank Tops',7,'upper'),
 ('stringers','Stringers',8,'upper'),
 ('sleeveless','Vests',9,'upper'),
 ('hoodies','Hoodies',10,'upper'),
 ('jackets','Jackets',11,'upper'),
 ('shorts','Shorts',20,'lower'),
 ('hybrid-shorts','Hybrid Shorts',21,'lower'),
 ('gym-shorts','Gym Shorts',22,'lower'),
 ('tracks','Track Pants',23,'lower')
on conflict (slug) do update set name = excluded.name, sort_order = excluded.sort_order, body_part = excluded.body_part;

-- ---------- products: Amazon-style page content, offers, discounts ----------
alter table public.products
  add column if not exists long_description text,
  add column if not exists highlights text[] not null default '{}',
  add column if not exists details jsonb not null default '{}'::jsonb,
  add column if not exists how_to_use text,
  add column if not exists care_instructions text,
  add column if not exists discount_percent numeric(5,2) not null default 0 check (discount_percent between 0 and 90),
  add column if not exists bulk_tiers jsonb not null default '[]'::jsonb,   -- [{"min_qty":30,"percent":10}]
  add column if not exists offers text[] not null default '{}',
  add column if not exists new_arrival boolean not null default false;

-- ---------- orders / items: discounts ----------
alter table public.orders add column if not exists discount_total numeric(10,2) not null default 0 check (discount_total >= 0);
alter table public.orders add column if not exists coupon_code text;
alter table public.order_items add column if not exists list_price numeric(10,2);

-- ---------- reviews: per product + customer submissions ----------
alter table public.reviews add column if not exists product_id uuid references public.products(id) on delete cascade;
alter table public.reviews add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table public.reviews add column if not exists title text;
create index if not exists reviews_product_idx on public.reviews(product_id) where is_approved;

-- ---------- editable site content (text + image URLs), banners, videos ----------
create table if not exists public.site_content (
  key text primary key, value text not null default '', updated_at timestamptz not null default now());
drop trigger if exists site_content_updated on public.site_content;
create trigger site_content_updated before update on public.site_content for each row execute function public.set_updated_at();

create table if not exists public.banners (
  id uuid primary key default gen_random_uuid(),
  desktop_url text, mobile_url text, alt text,
  sort_order int not null default 0, is_active boolean not null default true,
  created_at timestamptz not null default now(),
  check (desktop_url is not null or mobile_url is not null));

create table if not exists public.site_videos (
  id uuid primary key default gen_random_uuid(),
  video_url text not null, poster_url text, title text,
  sort_order int not null default 0, is_active boolean not null default true,
  created_at timestamptz not null default now());

-- ---------- coupons (validated ONLY on the server; not readable by customers) ----------
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code = upper(code) and char_length(code) between 3 and 30),
  kind text not null check (kind in ('percent','flat')),
  value numeric(10,2) not null check (value > 0),
  min_order numeric(10,2) not null default 0,
  max_uses int check (max_uses is null or max_uses > 0),
  used_count int not null default 0,
  expires_at timestamptz, is_active boolean not null default true,
  created_at timestamptz not null default now(),
  check (kind <> 'percent' or value <= 90));

-- ---------- RLS ----------
alter table public.site_content enable row level security;
alter table public.banners enable row level security;
alter table public.site_videos enable row level security;
alter table public.coupons enable row level security;

drop policy if exists "content_read" on public.site_content;
create policy "content_read" on public.site_content for select using (true);
drop policy if exists "content_admin_all" on public.site_content;
create policy "content_admin_all" on public.site_content for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "banners_read" on public.banners;
create policy "banners_read" on public.banners for select using (is_active or public.is_admin());
drop policy if exists "banners_admin_all" on public.banners;
create policy "banners_admin_all" on public.banners for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "videos_read" on public.site_videos;
create policy "videos_read" on public.site_videos for select using (is_active or public.is_admin());
drop policy if exists "videos_admin_all" on public.site_videos;
create policy "videos_admin_all" on public.site_videos for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "coupons_admin_all" on public.coupons;
create policy "coupons_admin_all" on public.coupons for all using (public.is_admin()) with check (public.is_admin());

-- Signed-in customers may submit a review (always pending moderation).
drop policy if exists "reviews_insert_own" on public.reviews;
create policy "reviews_insert_own" on public.reviews for insert to authenticated
  with check (user_id = auth.uid() and is_approved = false and product_id is not null);

-- Enquiries now go through the submit-enquiry function (validation, rate limit, email). Close the direct door.
drop policy if exists "enquiries_insert_public" on public.enquiries;
revoke insert on public.enquiries from anon, authenticated;

grant select on public.site_content, public.banners, public.site_videos to anon, authenticated;
grant insert, update, delete on public.site_content, public.banners, public.site_videos to authenticated; -- admin policies gate these
grant select, insert, update, delete on public.coupons to authenticated;                                   -- admin policy only
grant insert on public.reviews to authenticated;

-- ---------- storage: admin-managed public media (banners, videos, site images) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-media','site-media', true, 104857600,
        array['image/jpeg','image/png','image/webp','image/avif','video/mp4','video/webm'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "site_media_admin_write" on storage.objects;
create policy "site_media_admin_write" on storage.objects for all to authenticated
  using (bucket_id = 'site-media' and public.is_admin()) with check (bucket_id = 'site-media' and public.is_admin());

-- ---------- payment confirmation: now also counts coupon usage ----------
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
    update public.orders set status='paid' where id = ord.id;
    update public.product_variants v set stock = greatest(v.stock - oi.quantity, 0)
      from public.order_items oi
      join public.product_variants pv on pv.id = oi.variant_id
      join public.products p on p.id = pv.product_id
     where oi.order_id = ord.id and v.id = oi.variant_id and p.made_to_order = false;
    insert into public.inventory_movements(variant_id, delta, reason, order_id)
      select oi.variant_id, -oi.quantity, 'order_paid', ord.id from public.order_items oi
       where oi.order_id = ord.id and oi.variant_id is not null;
    if ord.coupon_code is not null then
      update public.coupons set used_count = used_count + 1 where code = ord.coupon_code;
    end if;
  end if;
  return 'paid';
end $$;
revoke all on function public.mark_payment_paid(text,text,bigint) from public, anon, authenticated;
grant execute on function public.mark_payment_paid(text,text,bigint) to service_role;
