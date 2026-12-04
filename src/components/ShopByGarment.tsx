import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchCategories } from '../lib/api';
import type { Category } from '../lib/types';
import { garmentFor, ProductArt } from '../lib/placeholder';
import { Reveal } from './motion';

/*
 * Home: one tile per category, each showing the garment (an uploaded category image when Admin has set one, otherwise a reference
 * illustration), linking to the shop filtered to that category. Hidden until categories load, so nothing flashes.
 */
const COLOURS = ['Red', 'Black', 'White', 'Navy', 'Grey', 'Maroon', 'Royal Blue'];

export default function ShopByGarment() {
  const [cats, setCats] = useState<Category[] | null>(null);
  useEffect(() => { fetchCategories().then(setCats).catch(() => setCats([])); }, []);
  if (!cats || cats.length === 0) return null;
  return (
    <section className="section !pt-4" aria-label="Shop by garment">
      <div className="container-x">
        <Reveal><p className="eyebrow">Our range</p><h2 className="h-display mt-2 text-3xl sm:text-4xl">Shop by garment</h2></Reveal>
        <div className="no-scrollbar -mx-4 mt-6 flex snap-x snap-proximity scroll-pl-4 gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:scroll-pl-6 sm:px-6 lg:mx-0 lg:scroll-pl-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0">
          {cats.slice(0, 15).map((c, i) => {
            const kind = garmentFor({ name: c.name, categoryName: c.name, categorySlug: c.slug, bodyPart: c.body_part });
            return (
              <Link key={c.id} to={`/shop?cat=${c.slug}`} className="gloss-card group block w-40 shrink-0 snap-start sm:w-44 lg:w-auto">
                <div className="zoom-wrap relative aspect-square bg-mint-100">
                  <div className="absolute inset-0">
                    {c.image_url ? <img src={c.image_url} alt="" loading="lazy" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center p-3"><ProductArt kind={kind} color={COLOURS[i % COLOURS.length]} label={c.name} /></div>}
                  </div>
                </div>
                <p className="relative z-10 px-3 py-3 text-center font-display text-sm font-semibold leading-snug">{c.name}</p>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
