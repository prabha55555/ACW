import { useMemo } from 'react';
import { ProductRail } from './Carousels';
import { useRecent } from '../lib/recent';
import { useProducts } from '../lib/useProducts';

/** `contained` wraps the rail in the page container, for pages that do not already sit inside one (the rail's negative margins would otherwise push the page wider than the screen). */
export default function RecentlyViewed({ excludeSlug, className = '', contained = false }: { excludeSlug?: string; className?: string; contained?: boolean }) {
  const slugs = useRecent(); const products = useProducts();
  const list = useMemo(() => (products ? slugs.filter((s) => s !== excludeSlug).map((s) => products.find((p) => p.slug === s)).filter((p): p is NonNullable<typeof p> => !!p).slice(0, 10) : []), [slugs, products, excludeSlug]);
  if (list.length < 1) return null;
  const rail = <ProductRail products={list} eyebrow="Pick up where you left off" title="Recently viewed" />;
  return <section className={className}>{contained ? <div className="container-x">{rail}</div> : rail}</section>;
}
