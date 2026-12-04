import { useCallback, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { PlaceholderTee } from '../lib/placeholder';
import { FEATURES } from '../lib/config';
import { useContent } from '../lib/content';
import { useProducts } from '../lib/useProducts';
import { SplitWords } from './motion';
import { ModelViewer } from './ProductViewer';

/** Depth strength for each layer: the pointer moves the layers by different amounts, which reads as 3D depth. */
const layer = (d: number) => ({ '--d': d } as CSSProperties);

/** First screen: the featured product, large, on soft colour layers that drift with the pointer. Title in the page's h1. */
export default function Hero() {
  const title = useContent('hero_title'); const sub = useContent('hero_sub'); const own = useContent('hero_image');
  const products = useProducts();
  const featured = products?.find((p) => p.is_featured && p.image_urls[0]) ?? products?.find((p) => p.image_urls[0]);
  const img = own || featured?.image_urls[0] || '';
  const model = featured?.model_url || '';
  // 3D for the featured product: its .glb when it has one, otherwise a garment built in code with its own photo on the front.
  // The owner's own hero image (hero_image) stays a plain photo. Waits for the products to load (null) so nothing flashes.
  const threeD = !!model || (FEATURES.proceduralGarment3D && products !== null && !own);
  const [modelOk, setModelOk] = useState(true);
  const [modelReady, setModelReady] = useState(false);
  const onFail = useCallback(() => setModelOk(false), []);
  const onReady = useCallback(() => setModelReady(true), []);
  const stage = useRef<HTMLDivElement>(null);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = stage.current; if (!el || e.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    el.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };
  const onLeave = () => { const el = stage.current; if (!el) return; el.style.setProperty('--px', '0'); el.style.setProperty('--py', '0'); };
  const showModel = threeD && modelOk;

  return (
    <section className="container-x grid items-center gap-8 pb-10 pt-6 lg:min-h-[78vh] lg:grid-cols-[1.1fr_1fr] lg:gap-14 lg:pb-16" aria-labelledby="hero-title">
      <div>
        <h1 id="hero-title" className="font-display font-bold leading-[.98] tracking-[-0.035em] text-ink" style={{ fontSize: 'clamp(2.4rem, 6.4vw, 5.6rem)', textWrap: 'balance' }}>
          <SplitWords text={title} />
        </h1>
        <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.12, ease: [0.22, 1, 0.36, 1] }} className="mt-6 max-w-xl text-lg leading-relaxed text-ink">{sub}</motion.p>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.24, ease: [0.22, 1, 0.36, 1] }} className="mt-8 flex flex-wrap gap-3">
          <Link to="/shop" className="btn btn-primary !px-7 !py-3.5 text-base">Shop the collection <ArrowRight size={18} /></Link>
          <Link to="/custom-tshirts" className="btn btn-ghost !px-7 !py-3.5 text-base">Design a custom tee</Link>
        </motion.div>
      </div>

      <div ref={stage} onPointerMove={onMove} onPointerLeave={onLeave} className="relative mx-auto w-full max-w-md lg:max-w-none" style={{ perspective: 1200 }}>
        {/* depth layers: each moves a different distance with the pointer */}
        <div aria-hidden className="hero-layer absolute -left-2 top-[8%] h-24 w-24 rounded-full bg-butter-200 sm:h-32 sm:w-32" style={layer(-26)} />
        <div aria-hidden className="hero-layer absolute -right-4 bottom-[12%] h-20 w-36 rounded-full bg-peach-200 sm:h-28 sm:w-48" style={layer(18)} />
        <div aria-hidden className="hero-layer absolute right-[10%] top-[-4%] h-14 w-14 rounded-full bg-lilac-200" style={layer(30)} />
        <div className="hero-layer relative" style={layer(-8)}>
          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="hero-stage relative aspect-[4/5] overflow-hidden rounded-[2rem] bg-mint-100">
            <div className={`absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none ${showModel && modelReady ? 'opacity-0' : ''}`}>
              {img ? <img src={img} alt="" fetchPriority="high" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center p-6 sm:p-10"><PlaceholderTee color="Red" label="Aureson" /></div>}
            </div>
            {showModel && <ModelViewer compact url={model || undefined} photo={model ? undefined : featured?.image_urls[0] || undefined} garment={featured?.categories?.body_part === 'lower' ? 'shorts' : 'tee'} procedural={featured?.product_variants?.[0]?.color || 'Red'} alt={featured?.name ?? 'Featured product'} onFail={onFail} onReady={onReady} />}
            {/* one soft light sweep across the photo as it arrives (CSS, once) */}
            <span aria-hidden className="hero-sheen pointer-events-none absolute inset-y-0 left-0 z-10 w-1/2" />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
