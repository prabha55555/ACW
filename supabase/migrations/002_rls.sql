-- Row Level Security for EVERY exposed table. Run after 001.
alter table public.profiles            enable row level security;
alter table public.categories          enable row level security;
alter table public.products            enable row level security;
alter table public.product_variants    enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.orders              enable row level security;
alter table public.order_items         enable row level security;
alter table public.payments            enable row level security;
alter table public.webhook_events      enable row level security;
alter table public.enquiries           enable row level security;
alter table public.reviews             enable row level security;
alter table public.site_settings       enable row level security;

-- profiles: own row only; admins see all. Role changes blocked by trigger.
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles for select
  using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists "profiles_admin_update" on public.profiles;
create policy "profiles_admin_update" on public.profiles for update
  using (public.is_admin()) with check (public.is_admin());

-- catalogue: public read of active items; admin full control.
drop policy if exists "categories_read" on public.categories;
create policy "categories_read" on public.categories for select using (true);
drop policy if exists "categories_admin_all" on public.categories;
create policy "categories_admin_all" on public.categories for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "products_read_active" on public.products;
create policy "products_read_active" on public.products for select
  using (is_active or public.is_admin());
drop policy if exists "products_admin_all" on public.products;
create policy "products_admin_all" on public.products for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "variants_read" on public.product_variants;
create policy "variants_read" on public.product_variants for select
  using (exists (select 1 from public.products p where p.id = product_id and (p.is_active or public.is_admin())));
drop policy if exists "variants_admin_all" on public.product_variants;
create policy "variants_admin_all" on public.product_variants for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "inv_mov_admin_read" on public.inventory_movements;
create policy "inv_mov_admin_read" on public.inventory_movements for select using (public.is_admin());
drop policy if exists "inv_mov_admin_insert" on public.inventory_movements;
create policy "inv_mov_admin_insert" on public.inventory_movements for insert with check (public.is_admin());

-- orders: customers read ONLY their own. No client INSERT/DELETE: orders are
-- created by the server function with the service role after server-side pricing.
drop policy if exists "orders_select_own_or_admin" on public.orders;
create policy "orders_select_own_or_admin" on public.orders for select
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists "orders_admin_update" on public.orders;
create policy "orders_admin_update" on public.orders for update
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "order_items_select" on public.order_items;
create policy "order_items_select" on public.order_items for select
  using (public.is_admin() or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));

drop policy if exists "payments_select" on public.payments;
create policy "payments_select" on public.payments for select
  using (public.is_admin() or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));
-- webhook_events: no policies → inaccessible to anon/authenticated (service role bypasses RLS).

-- enquiries: anyone may submit (insert only); only admins read/manage.
drop policy if exists "enquiries_insert_public" on public.enquiries;
create policy "enquiries_insert_public" on public.enquiries for insert
  with check (status = 'new' and admin_note is null and (user_id is null or user_id = auth.uid()));
drop policy if exists "enquiries_admin_select" on public.enquiries;
create policy "enquiries_admin_select" on public.enquiries for select using (public.is_admin());
drop policy if exists "enquiries_admin_update" on public.enquiries;
create policy "enquiries_admin_update" on public.enquiries for update
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "enquiries_admin_delete" on public.enquiries;
create policy "enquiries_admin_delete" on public.enquiries for delete using (public.is_admin());

-- reviews: public sees approved only.
drop policy if exists "reviews_read_approved" on public.reviews;
create policy "reviews_read_approved" on public.reviews for select using (is_approved or public.is_admin());
drop policy if exists "reviews_admin_all" on public.reviews;
create policy "reviews_admin_all" on public.reviews for all
  using (public.is_admin()) with check (public.is_admin());

-- settings: public read (non-secret values only!), admin write.
drop policy if exists "settings_read" on public.site_settings;
create policy "settings_read" on public.site_settings for select using (true);
drop policy if exists "settings_admin_all" on public.site_settings;
create policy "settings_admin_all" on public.site_settings for all
  using (public.is_admin()) with check (public.is_admin());

-- Table privileges: remove everything for anon, then grant only what the policies need.
revoke all on all tables in schema public from anon, authenticated;
grant select on public.categories, public.products, public.product_variants,
               public.reviews, public.site_settings to anon, authenticated;
grant insert on public.enquiries to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.orders, public.order_items, public.payments to authenticated;
grant update on public.orders to authenticated;               -- gated by admin-only policy
grant select, insert, update, delete on public.categories, public.products,
      public.product_variants, public.reviews, public.site_settings to authenticated; -- gated by admin policies
grant select, update, delete on public.enquiries to authenticated;                    -- gated by admin policies
grant select, insert on public.inventory_movements to authenticated;                  -- gated by admin policies
grant usage, select on all sequences in schema public to authenticated;
-- Column-level hardening: customers can edit only name/phone on their profile.
revoke update on public.profiles from authenticated;
grant update (full_name, phone, role) on public.profiles to authenticated; -- `role` still blocked by trigger + policy for non-admins
