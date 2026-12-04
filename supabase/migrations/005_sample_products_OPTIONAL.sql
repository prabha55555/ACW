-- OPTIONAL demo data. Prices, GSM and stock are PLACEHOLDERS because your real
-- catalogue (names, prices, photos) is still to be supplied. Edit or delete them in
-- the Admin → Products page. Do not run this on a live store with real products.
with c as (select id, slug from public.categories)
insert into public.products (slug, name, description, category_id, fabric, gsm, sleeve, price, mrp, is_featured)
select * from (values
 ('sample-round-neck-tee','Classic Round Neck T-Shirt (sample)','Soft combed cotton knit. Placeholder listing — replace with your catalogue.', (select id from c where slug='round-neck'),'Cotton',180,'Half sleeve',299,399,true),
 ('sample-polo-tee','Premium Polo T-Shirt (sample)','Pique knit polo with a structured collar. Placeholder listing.', (select id from c where slug='polos'),'Cotton Pique',220,'Half sleeve',449,599,true),
 ('sample-dryfit-tee','Dry-fit Active T-Shirt (sample)','Breathable moisture-wicking polyester. Placeholder listing.', (select id from c where slug='active'),'Polyester',160,'Half sleeve',349,449,true),
 ('sample-hoodie','Fleece Hoodie (sample)','Brushed fleece hoodie. Placeholder listing.', (select id from c where slug='hoodies'),'Cotton Fleece',320,'Full sleeve',899,1199,false)
) as t(slug,name,description,category_id,fabric,gsm,sleeve,price,mrp,is_featured)
on conflict (slug) do nothing;

insert into public.product_variants (product_id, size, color, sku, stock)
select p.id, s.size, col.color, upper(left(p.slug,6))||'-'||s.size||'-'||left(col.color,3), 25
from public.products p
cross join (values ('S'),('M'),('L'),('XL')) as s(size)
cross join (values ('Black'),('Red'),('White')) as col(color)
where p.slug like 'sample-%'
on conflict do nothing;
