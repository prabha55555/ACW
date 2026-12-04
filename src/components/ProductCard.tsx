import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '../lib/types';
import { inr } from '../lib/format';
import { stockLabel } from '../lib/api';
import { garmentFor, ProductArt } from '../lib/placeholder';
import { FEATURES } from '../lib/config';
import WishlistButton from './Wishlist';
import { ModelViewer } from './ProductViewer';
import { effectivePercent } from '../../shared/pricing';
import { displayPrice, isNew } from '../lib/shopFilter';

/**
 * True while the element is near the viewport. With `sticky` it latches on the first time (a product's own .glb is
 * downloaded once and then kept). Without it, it follows the viewport, so a procedural tee exists only while its card
 * is on screen, and its WebGL context is released when the card scrolls away.
 */
function useNearView<T extends Element>(sticky = true) {
  const ref = useRef<T>(null); const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el || (sticky && seen)) return;
    if (typeof IntersectionObserver === 'undefined') { setSeen(true); return; }
    const io = new IntersectionObserver((entries) => {
      const on = entries.some((e) => e.isIntersecting);
      if (sticky) { if (on) { setSeen(true); io.disconnect(); } } else setSeen(on);
    }, { rootMargin: '160px' });
    io.observe(el); return () => io.disconnect();
  }, [seen, sticky]);
  return [ref, seen] as const;
}

export default function ProductCard({ p }: { p: Product }) {
  const s = stockLabel(p);
  const colors = [...new Set((p.product_variants ?? []).map((v) => v.color))];
  const pct = effectivePercent(p, 1);
  const price = displayPrice(p);
  const strike = pct > 0 ? Number(p.price) : p.mrp && p.mrp > price ? Number(p.mrp) : null;
  const kind = garmentFor({ name: p.name, categoryName: p.categories?.name, categorySlug: p.categories?.slug, bodyPart: p.categories?.body_part });
  const hasPhoto = !!p.image_urls[0];
  // 3D for every product: its own .glb when it has one, otherwise a garment built in code (tee or shorts) with the product's photo on the front
  const garment = p.categories?.body_part === 'lower' ? 'shorts' : 'tee';
  const [flipped, setFlipped] = useState(false);
  const [modelOk, setModelOk] = useState(true);
  const [modelReady, setModelReady] = useState(false);
  const [mediaRef, nearView] = useNearView<HTMLDivElement>(!!p.model_url);
  const has3d = !!p.model_url || FEATURES.proceduralGarment3D; // a real uploaded model, or the optional in-code cut-out
  const live = modelOk && nearView && has3d;
  const onFail = useCallback(() => setModelOk(false), []);
  const onReady = useCallback(() => setModelReady(true), []);
  // when the 3D viewer leaves the screen, the photo (or flat placeholder) comes back until it is ready again
  useEffect(() => { if (!live) setModelReady(false); }, [live]);
  const photo = hasPhoto ? (
    <img src={p.image_urls[0]} alt={p.name} loading="lazy" decoding="async" className="h-full w-full object-cover" />
  ) : (
    <div className="grid h-full place-items-center p-6"><ProductArt kind={kind} color={colors[0] || 'Red'} label={p.name} /></div>
  );
  return (
    <div className="scroll-rise">
      <div className="flip-scene">
        <div className={`flip-inner ${flipped ? 'is-flipped' : ''}`}>
          {/* front: photo (replaced by the turning 3D garment once it is ready) and the basics */}
          <div className="flip-front">
            <Link to={`/product/${p.slug}`} className="gloss-card group block">
              <div aria-hidden className="h-1.5 bg-brand-500" /><div ref={mediaRef} className="zoom-wrap relative aspect-[4/5] bg-mint-100">
                <div className={`absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none ${live && modelReady ? 'opacity-0' : ''}`}>{photo}</div>
                {live && <ModelViewer compact url={p.model_url || undefined} photo={p.model_url ? undefined : p.image_urls[0]} garment={garment} procedural={colors[0] || 'Red'} alt={p.name} onFail={onFail} onReady={onReady} />}
                <span className={`chip absolute left-3 top-3 z-10 ${s.ok ? 'bg-white/90 text-emerald-700' : 'bg-peach-200 text-ink'}`}>{s.text}</span>
                <WishlistButton productId={p.id} name={p.name} className="absolute bottom-3 right-3 z-20" />
                <div className="absolute right-3 top-3 z-10 flex flex-col items-end gap-1.5">
                  {pct > 0 && <span className="chip btn-primary !text-white">-{Math.round(pct)}%</span>}
                  {isNew(p) && <span className="chip bg-lilac-200 text-ink">New</span>}
                </div>
                {modelOk && has3d && <span className="chip absolute bottom-3 left-3 z-10 bg-lilac-100 text-ink">3D</span>}
              </div>
              <div className="relative z-10 p-4 sm:p-5">
                {p.categories?.name && <p className="text-xs font-medium text-brand-600">{p.categories.name}</p>}
                <h3 className="mt-1 line-clamp-2 font-display text-[15px] font-semibold leading-snug sm:text-base">{p.name}</h3>
                <div className="mt-3 flex items-end justify-between gap-2">
                  <div>
                    <span className="font-display text-lg font-bold">{inr(price)}</span>
                    {strike && <span className="ml-2 text-xs text-ink-400 line-through">{inr(strike)}</span>}
                  </div>
                  <span className="hidden text-xs text-ink-500 sm:block">{[p.fabric, p.gsm ? `${p.gsm} GSM` : null].filter(Boolean).join(' · ')}</span>
                </div>
                {(p.bulk_tiers?.length ?? 0) > 0 && <p className="mt-2 text-xs font-medium text-emerald-700">Bulk: {p.bulk_tiers[0].min_qty}+ pcs save {p.bulk_tiers[0].percent}%</p>}
                <button type="button" aria-pressed={flipped} onClick={(e) => { e.preventDefault(); e.stopPropagation(); setFlipped((f) => !f); }}
                  className="mt-3 inline-flex items-center rounded-full bg-lilac-100 px-3 py-1.5 text-xs font-semibold text-ink transition hover:bg-lilac-200">
                  {flipped ? 'Back to photo' : 'Details'}
                </button>
              </div>
            </Link>
          </div>
          {/* back: the details, shown on hover (mouse) or with the Details button (touch) */}
          <Link to={`/product/${p.slug}`} tabIndex={flipped ? 0 : -1} aria-hidden={!flipped} className="flip-back gloss-card group block p-5 sm:p-6">
            {p.categories?.name && <p className="text-xs font-medium text-brand-600">{p.categories.name}</p>}
            <h3 className="mt-1 font-display text-lg font-semibold leading-snug">{p.name}</h3>
            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-ink-500">Fabric</dt><dd className="text-right font-medium">{p.fabric || 'Ask us'}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-ink-500">GSM</dt><dd className="font-medium">{p.gsm || 'Ask us'}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-ink-500">Colours</dt><dd className="font-medium">{colors.length || 'Ask us'}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-ink-500">Availability</dt><dd className="text-right font-medium">{s.text}</dd></div>
              {(p.bulk_tiers?.length ?? 0) > 0 && <div className="flex justify-between gap-3"><dt className="text-ink-500">Bulk</dt><dd className="text-right font-medium text-emerald-700">{p.bulk_tiers[0].min_qty}+ pcs, {p.bulk_tiers[0].percent}% off</dd></div>}
            </dl>
            <p className="mt-5 font-display text-xl font-bold">{inr(price)}</p>
            <span className="btn btn-primary btn-sm mt-4">View product</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
