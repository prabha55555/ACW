-- Categories from your questionnaire + default settings. Safe to re-run.
insert into public.categories (slug, name, sort_order) values
 ('polos','Polo T-Shirts',1),
 ('round-neck','Round Neck T-Shirts',2),
 ('hoodies','Hoodies',3),
 ('tracks','Track Pants',4),
 ('shorts','Shorts',5),
 ('oversize','Oversize T-Shirts',6),
 ('active','Active T-Shirts',7),
 ('sleeveless','Sleeveless T-Shirts',8),
 ('dryfit-polos','Dry-fit Polos',9),
 ('jackets','Jackets',10)
on conflict (slug) do update set name = excluded.name, sort_order = excluded.sort_order;

insert into public.site_settings (key, value) values
 ('shipping', '{"tn_per_kg":50,"india_per_slab":100,"india_slab_qty":3}'::jsonb),
 ('announcement', '{"text":"Bulk orders from just 30 pcs · Delivery across India · Custom printing & embroidery","enabled":true}'::jsonb)
on conflict (key) do nothing;
