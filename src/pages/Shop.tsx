import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { SlidersHorizontal, X } from 'lucide-react';
import { PageHero, ProductSkeletons } from '../components/ui';
import ProductCard from '../components/ProductCard';
import { ProductRail } from '../components/Carousels';
import { fetchCategories, fetchProducts } from '../lib/api';
import type { Category, Product } from '../lib/types';
import { activeCount, applyFilters, facets, fromParams, isNew, matches, toParams, type Filters } from '../lib/shopFilter';
import { swatch } from '../lib/colors';
import { inr } from '../lib/format';
import { lockScroll } from '../lib/smooth';
import { useSeo } from '../lib/seo';
import { useContent } from '../lib/content';

const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

function Group({ title, children, open = true }: { title: string; children: React.ReactNode; open?: boolean }) {
  return <details open={open} className="group border-b border-ink/10 py-4"><summary className="flex cursor-pointer list-none items-center justify-between font-display text-sm font-semibold">{title}<span className="text-brand-500 transition-transform group-open:rotate-45">+</span></summary><div className="mt-3">{children}</div></details>;
}

function FilterPanel({ f, set, all, cats }: { f: Filters; set: (p: Partial<Filters>) => void; all: Product[]; cats: Category[] }) {
  const fc = useMemo(() => facets(all), [all]);
  const [min, setMin] = useState(f.min?.toString() ?? ''); const [max, setMax] = useState(f.max?.toString() ?? '');
  useEffect(() => { setMin(f.min?.toString() ?? ''); setMax(f.max?.toString() ?? ''); }, [f.min, f.max]);
  const visibleCats = cats.filter((c) => !f.body || c.body_part === f.body);
  const count = (slug: string) => all.filter((p) => matches(p, { ...f, cats: [] }) && p.categories?.slug === slug).length;
  const commitPrice = () => set({ min: min === '' ? null : Math.max(0, Number(min)), max: max === '' ? null : Math.max(0, Number(max)) });
  return (
    <div>
      <Group title="Body part">
        <div className="grid grid-cols-3 gap-2">
          {([['', 'All'], ['upper', 'Upper'], ['lower', 'Lower']] as const).map(([v, l]) => (
            <button key={v} onClick={() => set({ body: v, cats: v ? f.cats.filter((s) => cats.find((c) => c.slug === s)?.body_part === v) : f.cats })} aria-pressed={f.body === v} className={`btn btn-sm ${f.body === v ? 'btn-dark' : 'btn-ghost'}`}>{l}</button>
          ))}
        </div>
      </Group>
      <Group title="Category">
        <ul className="space-y-2">{visibleCats.map((c) => (
          <li key={c.id}><label className="flex cursor-pointer items-center gap-2.5 text-sm"><input type="checkbox" className="h-4 w-4 accent-[#e5232d]" checked={f.cats.includes(c.slug)} onChange={() => set({ cats: toggle(f.cats, c.slug) })} />{c.name}<span className="ml-auto text-xs text-ink-400">{count(c.slug)}</span></label></li>
        ))}</ul>
      </Group>
      <Group title="Price (₹)">
        <div className="flex items-center gap-2"><input className="field !px-3 !py-2" inputMode="numeric" placeholder={String(fc.minPrice)} aria-label="Minimum price" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ''))} onBlur={commitPrice} onKeyDown={(e) => e.key === 'Enter' && commitPrice()} /><span>–</span><input className="field !px-3 !py-2" inputMode="numeric" placeholder={String(fc.maxPrice)} aria-label="Maximum price" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ''))} onBlur={commitPrice} onKeyDown={(e) => e.key === 'Enter' && commitPrice()} /></div>
        <p className="mt-2 text-xs text-ink-500">Range in store: {inr(fc.minPrice)} – {inr(fc.maxPrice)}</p>
      </Group>
      {fc.sizes.length > 0 && <Group title="Size"><div className="flex flex-wrap gap-2">{fc.sizes.map((s) => <button key={s} onClick={() => set({ sizes: toggle(f.sizes, s) })} aria-pressed={f.sizes.includes(s)} className={`min-w-[2.75rem] rounded-xl border px-3 py-1.5 text-sm font-semibold transition ${f.sizes.includes(s) ? 'border-ink bg-ink text-white' : 'border-ink/15 bg-cement-100 hover:border-ink'}`}>{s}</button>)}</div></Group>}
      {fc.colors.length > 0 && <Group title="Colour"><div className="flex flex-wrap gap-2.5">{fc.colors.map((c) => <button key={c} onClick={() => set({ colors: toggle(f.colors, c) })} title={c} aria-label={c} aria-pressed={f.colors.map((x) => x.toLowerCase()).includes(c.toLowerCase())} className={`h-8 w-8 rounded-full border-2 transition ${f.colors.map((x) => x.toLowerCase()).includes(c.toLowerCase()) ? 'scale-110 border-brand-500 shadow-red' : 'border-cement-300 shadow-gloss'}`} style={{ background: `linear-gradient(145deg, rgba(255,255,255,.35), transparent 60%), ${swatch(c)}` }} />)}</div></Group>}
      {fc.fabrics.length > 0 && <Group title="Fabric" open={false}><ul className="space-y-2">{fc.fabrics.map((x) => <li key={x}><label className="flex cursor-pointer items-center gap-2.5 text-sm"><input type="checkbox" className="h-4 w-4 accent-[#e5232d]" checked={f.fabrics.map((y) => y.toLowerCase()).includes(x.toLowerCase())} onChange={() => set({ fabrics: toggle(f.fabrics, x) })} />{x}</label></li>)}</ul></Group>}
      <Group title="Availability & offers">
        <ul className="space-y-2.5 text-sm">
          {([['inStock', 'In stock only'], ['onOffer', 'On offer / discounted'], ['newOnly', 'New arrivals']] as const).map(([k, l]) => (
            <li key={k}><label className="flex cursor-pointer items-center gap-2.5"><input type="checkbox" className="h-4 w-4 accent-[#e5232d]" checked={f[k]} onChange={(e) => set({ [k]: e.target.checked } as Partial<Filters>)} />{l}</label></li>
          ))}
        </ul>
      </Group>
    </div>
  );
}

export default function Shop() {
  const { category } = useParams();
  const [sp, setSp] = useSearchParams();
  useSeo({ title: 'Shop', description: 'Comfort tees, tank tops, stringers, gym and hybrid shorts, track pants and hoodies. Filter by size, colour, price and offers.' });
  const title = useContent('shop_title'); const sub = useContent('shop_sub');
  const [cats, setCats] = useState<Category[]>([]);
  const [all, setAll] = useState<Product[] | null>(null);
  const [err, setErr] = useState(''); const [drawer, setDrawer] = useState(false);
  const f = useMemo(() => fromParams(sp), [sp]);
  const set = (patch: Partial<Filters>) => setSp(toParams({ ...f, ...patch }), { replace: true });

  useEffect(() => { fetchCategories().then(setCats).catch(() => undefined); fetchProducts().then(setAll).catch(() => { setErr('Could not load products. Please try again.'); setAll([]); }); }, []);
  useEffect(() => { lockScroll(drawer); return () => lockScroll(false); }, [drawer]);

  const list = useMemo(() => applyFilters(all ?? [], f), [all, f]);
  const fresh = useMemo(() => (all ?? []).filter((p) => isNew(p)).slice(0, 12), [all]);
  const n = activeCount(f);

  if (category) return <Navigate to={`/shop?cat=${encodeURIComponent(category)}`} replace />;

  const chips: { label: string; clear: () => void }[] = [
    ...(f.q ? [{ label: `“${f.q}”`, clear: () => set({ q: '' }) }] : []),
    ...(f.body ? [{ label: f.body === 'upper' ? 'Upper body' : 'Lower body', clear: () => set({ body: '' }) }] : []),
    ...f.cats.map((s) => ({ label: cats.find((c) => c.slug === s)?.name ?? s, clear: () => set({ cats: f.cats.filter((x) => x !== s) }) })),
    ...f.sizes.map((s) => ({ label: `Size ${s}`, clear: () => set({ sizes: f.sizes.filter((x) => x !== s) }) })),
    ...f.colors.map((s) => ({ label: s, clear: () => set({ colors: f.colors.filter((x) => x !== s) }) })),
    ...f.fabrics.map((s) => ({ label: s, clear: () => set({ fabrics: f.fabrics.filter((x) => x !== s) }) })),
    ...(f.min !== null || f.max !== null ? [{ label: `₹${f.min ?? 0} – ${f.max !== null ? '₹' + f.max : 'any'}`, clear: () => set({ min: null, max: null }) }] : []),
    ...(f.inStock ? [{ label: 'In stock', clear: () => set({ inStock: false }) }] : []),
    ...(f.onOffer ? [{ label: 'On offer', clear: () => set({ onOffer: false }) }] : []),
    ...(f.newOnly ? [{ label: 'New arrivals', clear: () => set({ newOnly: false }) }] : []),
  ];
  const panel = all ? <FilterPanel f={f} set={set} all={all} cats={cats} /> : null;

  return (
    <>
      <PageHero eyebrow="Shop" title={title}>{sub}</PageHero>
      <div className="container-x pb-10">
        {n === 0 && fresh.length > 0 && <div className="mb-10"><ProductRail products={fresh} eyebrow="Just in" title="New Arrivals" action={<button className="btn btn-ghost btn-sm" onClick={() => set({ newOnly: true })}>See all</button>} /></div>}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input className="field sm:max-w-sm" placeholder="Search products…" value={f.q} onChange={(e) => set({ q: e.target.value })} aria-label="Search products" />
          <div className="flex gap-3 sm:ml-auto">
            <button className="btn btn-ghost lg:hidden" onClick={() => setDrawer(true)}><SlidersHorizontal size={16} /> Filters{n > 0 && <span className="chip btn-primary !px-2 !py-0.5 !text-white">{n}</span>}</button>
            <select className="field sm:w-52" value={f.sort} onChange={(e) => set({ sort: e.target.value as Filters['sort'] })} aria-label="Sort products">
              <option value="new">Newest first</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="popular">Most popular</option><option value="discount">Biggest discount</option>
            </select>
          </div>
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-[17rem_1fr]">
          <aside className="glass hidden h-fit rounded-3xl px-5 py-2 lg:sticky lg:top-28 lg:block" aria-label="Filters">{panel}</aside>
          <div>
            <div className="mb-4 flex flex-wrap items-center gap-2" aria-live="polite">
              <span className="text-sm text-ink-500">{all ? `${list.length} product${list.length === 1 ? '' : 's'}` : 'Loading…'}</span>
              {chips.map((c) => <button key={c.label} onClick={c.clear} className="chip gap-1 bg-cement-50/80 text-ink shadow-gloss hover:bg-cement-50">{c.label}<X size={12} /></button>)}
              {n > 0 && <button className="text-xs font-semibold text-brand-600" onClick={() => setSp(new URLSearchParams(), { replace: true })}>Clear all</button>}
            </div>
            {err && <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{err}</p>}
            <div className="grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-3">
              {all === null ? <ProductSkeletons n={6} /> : (
                <AnimatePresence mode="popLayout">
                  {list.map((p, i) => (
                    <motion.div key={p.id} layout initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.45, delay: Math.min(i, 8) * 0.04 }}><ProductCard p={p} /></motion.div>
                  ))}
                </AnimatePresence>
              )}
            </div>
            {all && list.length === 0 && !err && (
              <div className="glass mx-auto mt-6 max-w-md rounded-3xl p-8 text-center"><h2 className="font-display text-lg font-semibold">No products match these filters</h2><p className="mt-2 text-sm text-ink-500">Try removing a filter, or <Link to="/custom-tshirts" className="font-semibold text-brand-600">request a custom order</Link>.</p>{n > 0 && <button className="btn btn-primary mt-4" onClick={() => setSp(new URLSearchParams(), { replace: true })}>Clear filters</button>}</div>
            )}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {drawer && (<>
          <motion.div className="fixed inset-0 z-[60] bg-ink/50 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} />
          <motion.aside role="dialog" aria-modal="true" aria-label="Filters" className="glass fixed inset-y-0 left-0 z-[61] flex w-[88%] max-w-sm flex-col" initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'spring', damping: 32, stiffness: 300 }}>
            <div className="flex items-center justify-between p-5 pb-2"><h2 className="font-display text-lg font-semibold">Filters</h2><button onClick={() => setDrawer(false)} aria-label="Close filters"><X /></button></div>
            <div className="flex-1 overflow-y-auto px-5" data-lenis-prevent>{panel}</div>
            <div className="grid grid-cols-2 gap-3 border-t border-ink/10 p-4"><button className="btn btn-ghost" onClick={() => setSp(new URLSearchParams(), { replace: true })}>Clear all</button><button className="btn btn-primary" onClick={() => setDrawer(false)}>Show {list.length}</button></div>
          </motion.aside>
        </>)}
      </AnimatePresence>
    </>
  );
}
