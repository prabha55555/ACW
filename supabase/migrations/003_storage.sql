-- Storage buckets & policies.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images','product-images', true, 5242880, array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('review-media','review-media', true, 52428800, array['image/jpeg','image/png','image/webp','video/mp4','video/webm'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Private bucket for customer design uploads on custom/bulk enquiries.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('enquiry-uploads','enquiry-uploads', false, 5242880,
        array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Public buckets: anyone can read objects; only admins can write.
drop policy if exists "product_images_admin_write" on storage.objects;
create policy "product_images_admin_write" on storage.objects for all to authenticated
  using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "review_media_admin_write" on storage.objects;
create policy "review_media_admin_write" on storage.objects for all to authenticated
  using (bucket_id = 'review-media' and public.is_admin())
  with check (bucket_id = 'review-media' and public.is_admin());

-- Enquiry uploads: anyone can upload (insert only) into the `incoming/` folder; only admins can read/delete.
drop policy if exists "enquiry_uploads_insert" on storage.objects;
create policy "enquiry_uploads_insert" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'enquiry-uploads' and (storage.foldername(name))[1] = 'incoming');
drop policy if exists "enquiry_uploads_admin_read" on storage.objects;
create policy "enquiry_uploads_admin_read" on storage.objects for select to authenticated
  using (bucket_id = 'enquiry-uploads' and public.is_admin());
drop policy if exists "enquiry_uploads_admin_delete" on storage.objects;
create policy "enquiry_uploads_admin_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'enquiry-uploads' and public.is_admin());
