import { useEffect, useState } from 'react';
import { fetchProducts } from './api';
import type { Product } from './types';

let cache: Product[] | null = null; let inflight: Promise<Product[]> | null = null; let at = 0;
/** All active products, shared by search suggestions, related/recent rails and the wishlist (cached for 2 minutes). */
export function useProducts(): Product[] | null {
  const [list, setList] = useState<Product[] | null>(cache);
  useEffect(() => {
    if (cache && Date.now() - at < 120000) { setList(cache); return; }
    let live = true;
    inflight = inflight ?? fetchProducts().then((p) => { cache = p; at = Date.now(); return p; }).finally(() => { inflight = null; });
    inflight.then((p) => live && setList(p)).catch(() => live && setList((c) => c ?? []));
    return () => { live = false; };
  }, []);
  return list;
}
