import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { BadgePercent, Check, Minus, Plus, Ruler, Star, Tag, Truck } from 'lucide-react';
import { Spinner, Tick } from '../components/ui';
import { ProductRail } from '../components/Carousels';
import { Reveal } from '../components/motion';
import { fetchProduct, fetchProducts, fetchReviews, stockLabel } from '../lib/api';
import type { Product, Review } from '../lib/types';
import { inr, dateFmt } from '../lib/format';
import { swatch } from '../lib/colors';
import { useCart } from '../lib/cart';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { garmentFor } from '../lib/placeholder';
import ReferenceGallery from '../components/ReferenceGallery';
import { FEATURES } from '../lib/config';
import { useContent, useSite } from '../lib/content';
import { effectivePercent, unitPrice } from '../../shared/pricing';
import { scrollToEl } from '../lib/smooth';
import { useSeo, siteBase } from '../lib/seo';
import { pushRecent } from '../lib/recent';
import { track } from '../lib/analytics';
import WishlistButton from '../components/Wishlist';
import PincodeCheck from '../components/PincodeCheck';
import RecentlyViewed from '../components/RecentlyViewed';
import { formatMeasure, sizeChartFor, type Unit } from '../lib/sizeCharts';

const TABS = [['overview', 'About this item'], ['details', 'Product details'], ['howto', 'How to use'], ['care', 'Wash & care'], ['reviews', 'Reviews'], ['related', 'More to explore']] as const;

function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return <span className="inline-flex gap-0.5 text-amber-500" role="img" aria-label={`${value.toFixed(1)} out of 5`}>{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={size} fill={n <= Math.round(value) ? 'currentColor' : 'none'} />)}</span>;
}

function ReviewForm({ productId, onDone }: { productId: string; onDone: () => void }) {
  const { user, profile } = useAuth();
  const [rating, setRating] = useState(5); const [title, setTitle] = useState(''); const [text, setText] = useState(''); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  if (!user) return <p className="text-sm text-ink-500"><Link to="/login" className="font-semibold text-brand-600">Sign in</Link> to write a review.</p>;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg('');
    const { error } = await supabase.from('reviews').insert({ product_id: productId, user_id: user.id, customer_name: (profile?.full_name || user.email?.split('@')[0] || 'Customer').slice(0, 60), rating, title: title.trim() || null, text: text.trim() || null, is_approved: false });
    setBusy(false);
    if (error) setMsg('Could not submit your review. Please try again.'); else { setMsg('Thanks! Your review will appear after approval.'); setTitle(''); setText(''); onDone(); }
  };
  return (
    <form onSubmit={submit} className="glass space-y-3 rounded-2xl p-5">
      <h3 className="font-display font-semibold">Write a review</h3>
      <div className="flex gap-1" role="radiogroup" aria-label="Rating">{[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} role="radio" aria-checked={rating === n} aria-label={`${n} star`} onClick={() => setRating(n)} className="text-amber-500"><Star size={24} fill={n <= rating ? 'currentColor' : 'none'} /></button>)}</div>
      <input className="field" placeholder="Headline (optional)" maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Review headline" />
      <textarea className="field" rows={3} placeholder="What did you like or dislike?" maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} aria-label="Review text" />
      <button disabled={busy} className="btn btn-dark btn-sm">{busy ? 'Submitting…' : 'Submit review'}</button><p role="status" className="text-sm text-brand-600">{msg}</p>
    </form>
  );
}

const SpinViewer = lazy(() => import('../components/ProductViewer').then((m) => ({ default: m.SpinViewer })));
const ModelViewer = lazy(() => import('../components/ProductViewer').then((m) => ({ default: m.ModelViewer })));

export default function ProductDetail() {
  const { slug = '' } = useParams();
  const nav = useNavigate(); const { add } = useCart(); const site = useSite();
  const defUse = useContent('default_how_to_use'); const defCare = useContent('default_care');
  const [p, setP] = useState<Product | null | undefined>(undefined);
  const [others, setOthers] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [img, setImg] = useState(0); const [color, setColor] = useState(''); const [size, setSize] = useState(''); const [qty, setQty] = useState(1);
  const [chart, setChart] = useState(false); const [unit, setUnit] = useState<Unit>('in'); const sizeChart = useContent('size_chart'); const [msg, setMsg] = useState(''); const [tab, setTab] = useState<string>('overview');
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [added, setAdded] = useState(false);
  const [mode, setMode] = useState<'photos' | 'spin' | '3d'>('photos'); const [modelFailed, setModelFailed] = useState(false);
  const failModel = useCallback(() => { setModelFailed(true); setMode('photos'); }, []);
  const spin = p?.spin_images ?? [];
  const has3d = !modelFailed && (!!p?.model_url || FEATURES.proceduralGarment3D); // real uploaded model, or the optional in-code cut-out
  const seoDesc = p ? (p.meta_description || p.description || p.long_description || '') : '';
  useSeo(p ? {
    title: p.meta_title || p.name, description: seoDesc || `${p.name} from Aureson Apparels, made in Tiruppur.`, image: p.image_urls[0], path: `/product/${p.slug}`, type: 'product',
    jsonLd: { '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: (seoDesc || p.name).slice(0, 500), image: p.image_urls, sku: p.slug, brand: { '@type': 'Brand', name: 'Aureson Apparels' },
      ...(p.categories?.name ? { category: p.categories.name } : {}),
      offers: { '@type': 'Offer', url: `${siteBase()}/product/${p.slug}`, priceCurrency: 'INR', price: String(Math.round(unitPrice(Number(p.price), effectivePercent(p, 1)) * 100) / 100), availability: stockLabel(p).ok ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' },
      ...(reviews.filter((r) => r.rating).length ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: (reviews.reduce((s, r) => s + (r.rating ?? 0), 0) / reviews.filter((r) => r.rating).length).toFixed(1), reviewCount: reviews.filter((r) => r.rating).length } } : {}) },
  } : { title: p === null ? 'Product not found' : 'Product', noindex: p === null });
  useEffect(() => { if (p) { pushRecent(p.slug); track('view_item', { value: Number(p.price), items: [{ id: p.id, name: p.name, price: Number(p.price) }] }); } }, [p?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const loadReviews = (id: string) => fetchReviews(id).then(setReviews).catch(() => setReviews([]));

  useEffect(() => {
    setP(undefined); setImg(0); setSize(''); setMsg('');
    fetchProduct(slug).then((x) => { setP(x); if (x?.product_variants?.length) setColor(x.product_variants[0].color); setQty(x?.min_order_qty ?? 1); if (x) loadReviews(x.id); }).catch(() => setP(null));
    fetchProducts().then(setOthers).catch(() => setOthers([]));
  }, [slug]);
  useEffect(() => { document.body.classList.add('pdp'); return () => document.body.classList.remove('pdp'); }, []);

  // scroll-spy for the sticky section tabs
  useEffect(() => {
    if (!p) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setTab(e.target.id); }), { rootMargin: '-35% 0px -60% 0px' });
    TABS.forEach(([id]) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [p, reviews.length, others.length]);

  const variants = p?.product_variants ?? [];
  const colors = useMemo(() => [...new Set(variants.map((v) => v.color))], [variants]);
  const sizes = useMemo(() => variants.filter((v) => v.color === color), [variants, color]);
  const chosen = variants.find((v) => v.color === color && v.size === size);
  const related = useMemo(() => (p ? others.filter((o) => o.id !== p.id).sort((a, b) => Number(b.categories?.slug === p.categories?.slug) - Number(a.categories?.slug === p.categories?.slug)) : []), [others, p]);
  const rated = reviews.filter((r) => r.rating);
  const avg = rated.length ? rated.reduce((s, r) => s + (r.rating ?? 0), 0) / rated.length : 0;

  if (p === undefined) return <Spinner />;
  if (p === null) return <div className="container-x py-24 text-center"><h1 className="h-display text-3xl">Product not found</h1><Link to="/shop" className="btn btn-primary mt-6">Back to shop</Link></div>;
  const sc = sizeChartFor(p.categories?.slug, p.categories?.body_part);

  const s = stockLabel(p);
  const base = Number(chosen?.price_override ?? p.price);
  const pct = effectivePercent(p, qty);
  const price = unitPrice(base, pct);
  const maxQty = p.made_to_order ? 500 : chosen?.stock ?? 1;
  const kind = garmentFor({ name: p.name, categoryName: p.categories?.name, categorySlug: p.categories?.slug, bodyPart: p.categories?.body_part });
  // Admin "details" lines can repeat a built-in label (e.g. Fabric). The admin's value replaces the built-in row, so labels stay unique.
  const extraDetails = Object.entries(p.details ?? {}) as [string, string][];
  const extraKeys = new Set(extraDetails.map(([k]) => k.trim().toLowerCase()));
  const builtIn: [string, string][] = [['Category', p.categories?.name ?? ''], ['Fabric', p.fabric ?? ''], ['GSM', p.gsm ? String(p.gsm) : ''], ['Sleeve', p.sleeve ?? ''], ['Minimum order', p.min_order_qty > 1 ? `${p.min_order_qty} pcs` : ''], ['Weight', `${p.weight_grams} g`]];
  const detailRows = [...builtIn.filter(([k]) => !extraKeys.has(k.toLowerCase())), ...extraDetails].filter(([, v]) => v) as [string, string][];
  const care = (p.care_instructions || defCare).split('\n').map((x) => x.trim()).filter(Boolean);
  const hasTiers = (p.bulk_tiers?.length ?? 0) > 0;

  const addToCart = (go: boolean) => {
    if (!chosen) { setMsg('Please select a colour and size.'); return; }
    if (!p.made_to_order && chosen.stock < 1) { setMsg('This size is out of stock.'); return; }
    const line = { variantId: chosen.id, productId: p.id, slug: p.slug, name: p.name, size: chosen.size, color: chosen.color, price: base, discountPercent: Number(p.discount_percent) || 0, bulkTiers: p.bulk_tiers ?? [], image: p.image_urls[0] ?? null, quantity: qty, stock: chosen.stock, madeToOrder: p.made_to_order, weightGrams: p.weight_grams, minQty: p.min_order_qty };
    track('add_to_cart', { value: price * qty, items: [{ id: p.id, name: p.name, price, quantity: qty }] });
    setMsg('');
    // Buy now goes straight to checkout with only this item; Add to cart keeps the cart flow.
    if (go) { nav('/checkout', { state: { buyNow: line } }); return; }
    add(line); setAdded(true); window.setTimeout(() => setAdded(false), 1800);
  };
  const jump = (id: string) => { const el = document.getElementById(id); if (el) scrollToEl(el); };

  return (
    <div className="container-x py-6 sm:py-10">
      <nav className="mb-5 text-sm text-ink-500" aria-label="Breadcrumb"><Link to="/shop" className="hover:text-ink">Shop</Link> / {p.categories && <Link to={`/shop?cat=${p.categories.slug}`} className="hover:text-ink">{p.categories.name}</Link>} / <span className="text-ink">{p.name}</span></nav>

      <div className="grid gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
        {/* gallery */}
        <div className="flex min-w-0 flex-col-reverse gap-4 lg:flex-row">
          {p.image_urls.length > 1 && (
            <div className="no-scrollbar flex gap-3 overflow-x-auto lg:max-h-[34rem] lg:flex-col lg:overflow-y-auto">
              {p.image_urls.map((u, i) => <button key={u} onClick={() => setImg(i)} aria-label={`Show image ${i + 1}`} className={`h-20 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition ${i === img ? 'border-brand-500 shadow-red' : 'border-transparent opacity-70 hover:opacity-100'}`}><img src={u} alt="" className="h-full w-full object-cover" loading="lazy" /></button>)}
            </div>
          )}
          <div className={`gloss-card relative aspect-[4/5] flex-1 bg-cement-100 ${mode === 'photos' ? 'cursor-zoom-in' : ''}`}
            onMouseMove={(e) => { if (mode !== 'photos') return; const r = e.currentTarget.getBoundingClientRect(); setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }); }} onMouseLeave={() => setZoom(null)}>
            {mode === 'photos' && <AnimatePresence mode="wait">
              <motion.div key={img} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
                {p.image_urls[img] ? <img src={p.image_urls[img]} alt={p.name} className="h-full w-full object-cover transition-transform duration-200" style={zoom ? { transform: 'scale(1.9)', transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined} /> : <ReferenceGallery kind={kind} color={color || 'Red'} colors={[...new Set(variants.map((v) => v.color))]} name={p.name} />}
              </motion.div>
            </AnimatePresence>}
            <Suspense fallback={<div className="skeleton absolute inset-0" />}>
              {mode === 'spin' && spin.length > 1 && <SpinViewer images={spin} alt={p.name} />}
              {mode === '3d' && !modelFailed && <ModelViewer url={p.model_url || undefined} photo={p.model_url ? undefined : p.image_urls[0]} garment={p.categories?.body_part === 'lower' ? 'shorts' : 'tee'} procedural={color || p.product_variants?.[0]?.color || 'Red'} alt={p.name} onFail={failModel} />}
            </Suspense>
            {(spin.length > 1 || has3d) && (
              <div role="tablist" aria-label="Product view" className="absolute inset-x-0 bottom-3 z-10 flex justify-center gap-1.5" onMouseMove={(e) => e.stopPropagation()}>
                {([['photos', 'Photos', true], ['spin', '360°', spin.length > 1], ['3d', '3D', has3d]] as const).filter((m) => m[2]).map(([k, label]) => (
                  <button key={k} role="tab" aria-selected={mode === k} onClick={() => { setMode(k); setZoom(null); }} className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${mode === k ? 'bg-ink text-white' : 'bg-cement-100/90 text-ink hover:bg-cement-50'}`}>{label}</button>
                ))}
              </div>
            )}
            {pct > 0 && <span className="chip btn-primary absolute left-4 top-4 z-10 !text-white">-{Math.round(pct)}% OFF</span>}
            <WishlistButton productId={p.id} name={p.name} className="absolute right-4 top-4 z-10 !h-11 !w-11" />
          </div>
        </div>

        {/* buy box */}
        <motion.div className="min-w-0" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}>
          {p.categories && <p className="eyebrow">{p.categories.name}</p>}
          <h1 className="h-display mt-2 text-3xl sm:text-4xl">{p.name}</h1>
          {reviews.length > 0 && <button onClick={() => jump('reviews')} className="mt-2 flex items-center gap-2 text-sm"><Stars value={avg} /><span className="font-semibold">{avg.toFixed(1)}</span><span className="text-ink-500 underline">{reviews.length} review{reviews.length > 1 ? 's' : ''}</span></button>}
          <div className="mt-4 flex flex-wrap items-baseline gap-3">
            <span className="font-display text-4xl font-bold">{inr(price)}</span>
            {(pct > 0 || (p.mrp && p.mrp > price)) && <span className="text-lg text-ink-400 line-through">{inr(pct > 0 ? base : Number(p.mrp))}</span>}
            {pct > 0 && <span className="chip bg-emerald-100 text-emerald-700">You save {inr(base - price)} ({Math.round(pct)}%)</span>}
            <span className={`chip ${s.ok ? 'bg-emerald-100 text-emerald-700' : 'bg-ink text-white'}`}>{s.text}</span>
          </div>
          <p className="mt-1 text-xs text-ink-500">Inclusive of all taxes. Shipping calculated at checkout.</p>

          {(p.offers?.length > 0 || hasTiers) && (
            <div className="glass mt-5 rounded-2xl p-4">
              <h2 className="flex items-center gap-2 font-display text-sm font-semibold"><BadgePercent size={16} className="text-brand-500" /> Offers</h2>
              <ul className="mt-2 space-y-1.5 text-sm">
                {p.offers.map((o) => <li key={o} className="flex gap-2"><Tag size={14} className="mt-1 shrink-0 text-brand-500" />{o}</li>)}
                {hasTiers && p.bulk_tiers.map((t) => <li key={t.min_qty} className={`flex gap-2 ${qty >= t.min_qty ? 'font-semibold text-emerald-700' : ''}`}><Check size={14} className="mt-1 shrink-0" />Buy {t.min_qty}+ pcs and save {t.percent}%{qty >= t.min_qty ? ' (applied)' : ''}</li>)}
              </ul>
            </div>
          )}

          {variants.length > 0 ? (<>
            <div className="mt-6"><p className="label">Colour: <span className="normal-case text-ink">{color}</span></p>
              <div className="flex flex-wrap gap-3">{colors.map((c) => <button key={c} onClick={() => { setColor(c); setSize(''); setMsg(''); }} aria-label={c} aria-pressed={c === color} title={c} className={`h-10 w-10 rounded-full border-2 transition-[transform,border-color,box-shadow] duration-300 ${c === color ? 'scale-110 border-brand-500 shadow-red' : 'border-cement-300 shadow-gloss hover:scale-105'}`} style={{ background: `linear-gradient(145deg, rgba(255,255,255,.35), transparent 60%), ${swatch(c)}` }} />)}</div></div>
            <div className="mt-5">
              <div className="flex items-center justify-between"><p className="label !mb-0">Size</p><button type="button" onClick={() => setChart((v) => !v)} aria-expanded={chart} aria-controls="size-chart" className="flex items-center gap-1 text-xs font-semibold text-brand-600"><Ruler size={14} /> {chart ? 'Hide size chart' : 'Size chart'}</button></div>
              <div className="mt-2 flex flex-wrap gap-2">{sizes.map((v) => { const out = !p.made_to_order && v.stock < 1; return <button key={v.id} disabled={out} aria-pressed={v.size === size} onClick={() => { setSize(v.size); setMsg(''); setQty((q) => Math.min(Math.max(q, p.min_order_qty), p.made_to_order ? 500 : v.stock)); }} className={`min-w-[3rem] rounded-2xl border px-4 py-2.5 text-sm font-semibold transition-[border-color,background-color,color,box-shadow] duration-300 ${v.size === size ? 'border-ink bg-ink text-white shadow-lift' : out ? 'cursor-not-allowed border-ink/10 text-ink-400 line-through' : 'border-ink/10 bg-cement-100 hover:border-ink'}`}>{v.size}</button>; })}</div>
              {chosen && !p.made_to_order && <p className="mt-2 text-xs text-ink-500">{chosen.stock > 0 ? (chosen.stock <= 5 ? `Only ${chosen.stock} left` : `${chosen.stock} available`) : 'Out of stock'}</p>}
            </div>
            <AnimatePresence initial={false}>{chart && (
              <motion.section id="size-chart" aria-label="Size chart" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }} className="gloss-card mt-5">
                <div className="relative z-10 p-5 sm:p-6">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div><p className="label !mb-1">Size guide</p><h3 className="font-display text-xl font-semibold">{sc.title}</h3></div>
                    <div role="group" aria-label="Measurement unit" className="inline-flex rounded-full bg-cement-100 p-1 text-xs font-semibold">
                      {(['in', 'cm'] as const).map((u) => <button key={u} type="button" aria-pressed={unit === u} onClick={() => setUnit(u)} className={`rounded-full px-3.5 py-1.5 transition-colors ${unit === u ? 'bg-ink text-white' : 'text-ink-600 hover:text-ink'}`}>{u === 'in' ? 'Inches' : 'Centimetres'}</button>)}
                    </div>
                  </div>
                  {sizeChart && <img src={sizeChart} alt="Size chart" loading="lazy" className="mt-5 w-full rounded-2xl bg-cement-100 object-contain" />}
                  <div className="mt-5 overflow-x-auto">
                    <table className="w-full min-w-[17rem] border-collapse text-sm tabular-nums">
                      <thead>
                        <tr className="border-b border-ink/15 text-[11px] uppercase tracking-[0.12em] text-ink-500">
                          <th scope="col" className="py-3 pr-3 text-left font-semibold">Size</th>
                          {sc.columns.map((c) => <th key={c} scope="col" className="px-3 py-3 text-right font-semibold">{c} <span className="normal-case tracking-normal">({unit})</span></th>)}
                        </tr>
                      </thead>
                      <tbody>
                        {sc.rows.map((r) => (
                          <tr key={r[0]} className="border-b border-ink/10 transition-colors last:border-0 hover:bg-ink/[0.03]">
                            <th scope="row" className="py-3 pr-3 text-left font-display text-base font-semibold">{r[0]}</th>
                            {r.slice(1).map((c, i) => <td key={i} className="px-3 py-3 text-right font-medium">{formatMeasure(c, unit)}</td>)}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <ul className="mt-5 space-y-1.5 border-t border-ink/10 pt-4 text-xs leading-relaxed text-ink-500">{sc.how.map((h) => <li key={h}>{h}</li>)}</ul>
                  <p className="mt-3 text-xs text-ink-500">Measurements are approximate. Between sizes? Choose the larger one.</p>
                </div>
              </motion.section>
            )}</AnimatePresence>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="glass flex items-center rounded-full"><button className="p-3" onClick={() => setQty((q) => Math.max(p.min_order_qty, q - 1))} aria-label="Decrease"><Minus size={16} /></button><span className="w-10 text-center font-semibold" aria-live="polite"><Tick value={qty} /></span><button className="p-3" onClick={() => setQty((q) => Math.min(maxQty, q + 1))} aria-label="Increase"><Plus size={16} /></button></div>
              <button className={`btn flex-1 ${added ? 'btn-dark' : 'btn-primary'}`} onClick={() => addToCart(false)} disabled={!s.ok} aria-live="polite">
                <AnimatePresence mode="wait" initial={false}><motion.span key={added ? 'a' : 'b'} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }} className="inline-flex items-center gap-2">{added ? <><Check size={16} /> Added to cart</> : 'Add to cart'}</motion.span></AnimatePresence>
              </button>
              <button className="btn btn-dark" onClick={() => addToCart(true)} disabled={!s.ok}>Buy now</button>
            </div>
            <p className="mt-3 min-h-[1.25rem] text-sm font-medium text-brand-600" role="status">{msg}</p>
          </>) : <p className="mt-6 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">Variants are not set up for this product yet.</p>}

          <PincodeCheck weightGrams={p.weight_grams} />
          <div className="glass mt-4 flex gap-3 rounded-2xl p-4 text-sm"><Truck className="mt-0.5 shrink-0 text-brand-500" size={18} /><p className="text-ink-600">Delivery across India. Tamil Nadu ₹50/kg; rest of India ₹100 per 3 tees. Online payment only (UPI, cards, net banking).</p></div>
          {p.highlights?.length > 0 && <ul className="mt-5 space-y-2 text-sm">{p.highlights.map((h) => <li key={h} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-emerald-600" />{h}</li>)}</ul>}
          <div className="glass mt-5 rounded-2xl p-4 text-sm"><p className="font-semibold">Need 30+ pieces or your own branding?</p><a className="btn btn-ghost btn-sm mt-3" href={site.wa(`Hi Aureson, I'm interested in "${p.name}" in bulk / custom.`)} target="_blank" rel="noreferrer">Ask for a quote on WhatsApp</a></div>
        </motion.div>
      </div>

      {/* sticky section tabs */}
      <div className="sticky top-[4.4rem] z-30 mt-12 sm:top-20">
        <div className="glass no-scrollbar flex gap-1 overflow-x-auto rounded-full p-1.5" role="tablist" aria-label="Product sections">
          {TABS.map(([id, label]) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => jump(id)} className={`relative shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${tab === id ? 'text-white' : 'text-ink-600 hover:text-ink'}`}>{tab === id && <motion.span layoutId="pdp-tab" className="btn-dark absolute inset-0 rounded-full" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}<span className="relative">{label}</span></button>)}
        </div>
      </div>

      <div className="mx-auto mt-4 max-w-4xl space-y-14 sm:space-y-20">
        <section id="overview" className="scroll-mt-32 pt-8"><Reveal><h2 className="h-display text-2xl sm:text-3xl">About this item</h2>
          <div className="mt-4 space-y-3 leading-relaxed text-ink-600">{(p.long_description || p.description || '').split('\n').filter(Boolean).map((t, i) => <p key={i}>{t}</p>)}{!(p.long_description || p.description) && <p>Quality knitwear from Tiruppur, made to move with you.</p>}</div></Reveal></section>

        <section id="details" className="scroll-mt-32"><Reveal><h2 className="h-display text-2xl sm:text-3xl">Product details</h2>
          <dl className="gloss-card mt-5">{detailRows.map(([k, v]) => <div key={k} className="relative z-10 grid grid-cols-[9rem_1fr] gap-4 px-5 py-3 text-sm sm:grid-cols-[12rem_1fr]"><dt className="text-ink-500">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl></Reveal></section>

        <section id="howto" className="scroll-mt-32"><Reveal><h2 className="h-display text-2xl sm:text-3xl">How to use</h2><div className="mt-4 space-y-3 leading-relaxed text-ink-600">{(p.how_to_use || defUse).split('\n').filter(Boolean).map((t, i) => <p key={i}>{t}</p>)}</div></Reveal></section>

        <section id="care" className="scroll-mt-32"><Reveal><h2 className="h-display text-2xl sm:text-3xl">How to wash &amp; care</h2><ul className="mt-4 grid gap-3 sm:grid-cols-2">{care.map((c) => <li key={c} className="glass flex gap-3 rounded-2xl p-4 text-sm"><Check size={16} className="mt-0.5 shrink-0 text-emerald-600" />{c}</li>)}</ul></Reveal></section>

        <section id="reviews" className="scroll-mt-32"><Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4"><h2 className="h-display text-2xl sm:text-3xl">Customer reviews</h2>{reviews.length > 0 && <div className="flex items-center gap-2"><Stars value={avg} size={20} /><span className="font-display text-xl font-bold">{avg.toFixed(1)}</span><span className="text-sm text-ink-500">({reviews.length})</span></div>}</div>
          <div className="mt-5 grid gap-6 md:grid-cols-[1fr_20rem]">
            <div className="space-y-4">{reviews.length === 0 ? <p className="glass rounded-2xl p-6 text-sm text-ink-500">No reviews yet. Be the first to review this product.</p> : reviews.map((r) => (
              <article key={r.id} className="gloss-card"><div className="relative z-10 p-5"><div className="flex items-center gap-3"><span className="btn-dark grid h-9 w-9 place-items-center rounded-full text-xs font-bold">{r.customer_name.slice(0, 1).toUpperCase()}</span><div><p className="text-sm font-semibold">{r.customer_name}</p>{r.created_at && <p className="text-xs text-ink-400">{dateFmt(r.created_at)}</p>}</div></div>
                {r.rating && <div className="mt-3"><Stars value={r.rating} size={14} /></div>}{r.title && <h3 className="mt-1 font-display font-semibold">{r.title}</h3>}{r.text && <p className="mt-1 text-sm leading-relaxed text-ink-600">{r.text}</p>}{r.photo_url && <img src={r.photo_url} alt="" loading="lazy" className="mt-3 h-28 rounded-xl object-cover" />}</div></article>))}</div>
            <ReviewForm productId={p.id} onDone={() => undefined} />
          </div></Reveal></section>
      </div>

      <section id="related" className="mt-16 scroll-mt-32 sm:mt-24">
        <ProductRail products={related} eyebrow="Keep browsing" title="More to explore" action={<Link to="/shop" className="link-u hidden text-sm font-semibold sm:block">View all</Link>} />
      </section>

      <RecentlyViewed excludeSlug={p.slug} className="mt-12" />

      {/* mobile buy bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-cement-300 bg-cement-50/90 px-4 py-3 backdrop-blur-xl lg:hidden" style={{ paddingBottom: 'max(.75rem, env(safe-area-inset-bottom))' }}>
        <div className="mx-auto flex max-w-xl items-center gap-3"><div className="leading-tight"><p className="font-display text-xl font-bold">{inr(price)}</p>{pct > 0 && <p className="text-xs text-ink-400 line-through">{inr(base)}</p>}</div><button className="btn btn-primary flex-1" onClick={() => { if (chosen) addToCart(false); else { jump('overview'); setMsg('Please select a colour and size.'); } }} disabled={!s.ok}>{chosen ? 'Add to cart' : 'Select size'}</button></div>
      </div>
      <div className="h-16 lg:hidden" />
    </div>
  );
}
