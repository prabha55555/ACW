-- Interactive product viewing: optional 360° photo sequence and optional GLB model per product.
alter table public.products add column if not exists spin_images text[] not null default '{}';
alter table public.products add column if not exists model_url text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-media','product-media', true, 26214400,
  array['image/jpeg','image/png','image/webp','image/avif','model/gltf-binary','application/octet-stream'])
on conflict (id) do nothing;

drop policy if exists "product-media public read" on storage.objects;
create policy "product-media public read" on storage.objects for select using (bucket_id = 'product-media');
drop policy if exists "product-media admin write" on storage.objects;
create policy "product-media admin write" on storage.objects for all
  using (bucket_id = 'product-media' and public.is_admin()) with check (bucket_id = 'product-media' and public.is_admin());
