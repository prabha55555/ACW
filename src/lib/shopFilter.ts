import type { Product } from './types';
import { effectivePercent, unitPrice } from '../../shared/pricing';

export interface Filters {
  q: string; cats: string[]; body: '' | 'upper' | 'lower'; sizes: string[]; colors: string[]; fabrics: string[];
  min: number | null; max: number | null; inStock: boolean; onOffer: boolean; newOnly: boolean;
  sort: 'new' | 'low' | 'high' | 'discount' | 'popular';
}
export const EMPTY_FILTERS: Filters = { q: '', cats: [], body: '', sizes: [], colors: [], fabrics: [], min: null, max: null, inStock: false, onOffer: false, newOnly: false, sort: 'new' };

const lc = (s: string) => s.trim().toLowerCase();
export const NEW_DAYS = 30;

export function isNew(p: Pick<Product, 'new_arrival' | 'created_at'>, now = Date.now()): boolean {
  if (p.new_arrival) return true;
  const t = Date.parse(p.created_at);
  return Number.isFinite(t) && now - t <= NEW_DAYS * 86400000;
}
/** Price a customer sees for one piece (after the product's own discount, before bulk tiers). */
export const displayPrice = (p: Product) => unitPrice(Number(p.price), effectivePercent(p, 1));
export const hasOffer = (p: Product) => (Number(p.discount_percent) || 0) > 0 || (p.bulk_tiers?.length ?? 0) > 0 || (p.offers?.length ?? 0) > 0;
export const totalStock = (p: Product) => (p.product_variants ?? []).reduce((s, v) => s + v.stock, 0);

export function matches(p: Product, f: Filters, now = Date.now()): boolean {
  if (f.q) {
    const hay = lc([p.name, p.categories?.name, p.fabric, p.description].filter(Boolean).join(' '));
    if (!f.q.split(/\s+/).every((w) => hay.includes(lc(w)))) return false;
  }
  if (f.body && p.categories?.body_part !== f.body) return false;
  if (f.cats.length && !(p.categories && f.cats.includes(p.categories.slug))) return false;
  if (f.fabrics.length && !(p.fabric && f.fabrics.map(lc).includes(lc(p.fabric)))) return false;
  const price = displayPrice(p);
  if (f.min !== null && price < f.min) return false;
  if (f.max !== null && price > f.max) return false;
  if (f.onOffer && !hasOffer(p)) return false;
  if (f.newOnly && !isNew(p, now)) return false;
  // size / colour / stock must be satisfied by the SAME variant, so "Size M + Black + in stock" is exact.
  if (f.sizes.length || f.colors.length || f.inStock) {
    const sizes = f.sizes.map(lc); const colors = f.colors.map(lc);
    const ok = (p.product_variants ?? []).some((v) =>
      (!sizes.length || sizes.includes(lc(v.size))) && (!colors.length || colors.includes(lc(v.color))) &&
      (!f.inStock || p.made_to_order || v.stock > 0));
    if (!ok) return false;
  }
  return true;
}

export function sortProducts(list: Product[], sort: Filters['sort']): Product[] {
  const l = [...list];
  if (sort === 'low') l.sort((a, b) => displayPrice(a) - displayPrice(b));
  else if (sort === 'high') l.sort((a, b) => displayPrice(b) - displayPrice(a));
  else if (sort === 'popular') l.sort((a, b) => (b.sold_count ?? 0) - (a.sold_count ?? 0) || Date.parse(b.created_at) - Date.parse(a.created_at));
  else if (sort === 'discount') l.sort((a, b) => effectivePercent(b, 1) - effectivePercent(a, 1));
  else l.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  return l;
}
export const applyFilters = (all: Product[], f: Filters, now = Date.now()) => sortProducts(all.filter((p) => matches(p, f, now)), f.sort);

export interface Facets { sizes: string[]; colors: string[]; fabrics: string[]; minPrice: number; maxPrice: number }
const SIZE_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', '5XL'];
export function facets(all: Product[]): Facets {
  const sizes = new Set<string>(); const colors = new Map<string, string>(); const fabrics = new Map<string, string>();
  let min = Infinity; let max = 0;
  for (const p of all) {
    const pr = displayPrice(p); min = Math.min(min, pr); max = Math.max(max, pr);
    if (p.fabric) fabrics.set(lc(p.fabric), p.fabric.trim());
    for (const v of p.product_variants ?? []) { sizes.add(v.size.trim().toUpperCase()); colors.set(lc(v.color), v.color.trim()); }
  }
  const rank = (s: string) => { const i = SIZE_ORDER.indexOf(s); return i === -1 ? 99 : i; };
  return {
    sizes: [...sizes].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b)),
    colors: [...colors.values()].sort(), fabrics: [...fabrics.values()].sort(),
    minPrice: Number.isFinite(min) ? Math.floor(min) : 0, maxPrice: Math.ceil(max),
  };
}

// ---- URL <-> filters (so filtered views are shareable and survive refresh/back) ----
const list = (v: string | null) => (v ? v.split(',').map((x) => x.trim()).filter(Boolean) : []);
const num = (v: string | null) => { if (v === null || v === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; };
export function fromParams(sp: URLSearchParams, routeCat?: string): Filters {
  const body = sp.get('body');
  const sort = sp.get('sort');
  const cats = list(sp.get('cat')); if (routeCat && !cats.includes(routeCat)) cats.push(routeCat);
  return {
    q: sp.get('q') ?? '', cats, body: body === 'upper' || body === 'lower' ? body : '', sizes: list(sp.get('size')), colors: list(sp.get('color')),
    fabrics: list(sp.get('fabric')), min: num(sp.get('min')), max: num(sp.get('max')), inStock: sp.get('stock') === '1', onOffer: sp.get('offer') === '1',
    newOnly: sp.get('new') === '1', sort: sort === 'low' || sort === 'high' || sort === 'discount' || sort === 'popular' ? sort : 'new',
  };
}
export function toParams(f: Filters): URLSearchParams {
  const sp = new URLSearchParams();
  if (f.q) sp.set('q', f.q); if (f.body) sp.set('body', f.body);
  if (f.cats.length) sp.set('cat', f.cats.join(',')); if (f.sizes.length) sp.set('size', f.sizes.join(','));
  if (f.colors.length) sp.set('color', f.colors.join(',')); if (f.fabrics.length) sp.set('fabric', f.fabrics.join(','));
  if (f.min !== null) sp.set('min', String(f.min)); if (f.max !== null) sp.set('max', String(f.max));
  if (f.inStock) sp.set('stock', '1'); if (f.onOffer) sp.set('offer', '1'); if (f.newOnly) sp.set('new', '1');
  if (f.sort !== 'new') sp.set('sort', f.sort);
  return sp;
}
export const activeCount = (f: Filters) => f.cats.length + f.sizes.length + f.colors.length + f.fabrics.length + (f.body ? 1 : 0) + (f.min !== null ? 1 : 0) + (f.max !== null ? 1 : 0) + (f.inStock ? 1 : 0) + (f.onOffer ? 1 : 0) + (f.newOnly ? 1 : 0) + (f.q ? 1 : 0);
