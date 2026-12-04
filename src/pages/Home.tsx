import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { BannerCarousel, ReviewsMarquee, VideoCarousel } from '../components/Carousels';
import BodyBoxes from '../components/BodyBoxes';
import ShopByGarment from '../components/ShopByGarment';
import { Item, Reveal, SplitWords, Stagger } from '../components/motion';
import { useContent, useContentList } from '../lib/content';
import InstagramFeed from '../components/InstagramFeed';
import RecentlyViewed from '../components/RecentlyViewed';
import { useSeo } from '../lib/seo';
import Hero from '../components/Hero';

interface Step { t: string; d: string }
interface Faq { q: string; a: string }

/** Home layout (top to bottom): instructions, banner, "Wear the Comfort" videos, reviews, upper/lower body, FAQ. */
export default function Home() {
  useSeo({});
  const steps = useContentList<Step>('home_steps');
  const faqs = useContentList<Faq>('faq_items').slice(0, 6);
  const faqTitle = useContent('home_faq_title');
  const [open, setOpen] = useState<number | null>(0);
  return (
    <>
      <Hero />
      {steps.length > 0 && (
        <section className="container-x pt-2 pb-6" aria-label="How to order">
          <Stagger className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4" gap={0.07}>
            {steps.map((s, i) => (
              <Item key={i} className="w-[16rem] shrink-0 snap-start sm:w-auto">
                <div className="glass h-full rounded-2xl p-4"><div className="flex items-start gap-3"><span className="btn-dark grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold">{i + 1}</span><div><h3 className="font-display text-sm font-semibold">{s.t}</h3><p className="mt-0.5 text-xs leading-relaxed text-ink-500">{s.d}</p></div></div></div>
              </Item>
            ))}
          </Stagger>
        </section>
      )}

      <BannerCarousel />
      <VideoCarousel />
      <ReviewsMarquee />
      <BodyBoxes />
      <ShopByGarment />

      {faqs.length > 0 && (
        <section className="section">
          <div className="container-x max-w-3xl">
            <Reveal className="text-center"><p className="eyebrow justify-center">FAQs</p><h2 className="h-display mt-3 text-3xl sm:text-4xl"><SplitWords text={faqTitle} scroll /></h2></Reveal>
            <Stagger className="mt-8 space-y-3" gap={0.08}>
              {faqs.map((f, i) => (
                <Item key={i}><div className="glass overflow-hidden rounded-2xl">
                  <h3><button className="flex w-full items-center justify-between gap-4 p-5 text-left font-display font-semibold" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>{f.q}<motion.span animate={{ rotate: open === i ? 45 : 0 }} className="shrink-0 text-brand-500"><Plus size={20} /></motion.span></button></h3>
                  <AnimatePresence initial={false}>{open === i && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden"><p className="px-5 pb-5 text-ink-500">{f.a}</p></motion.div>}</AnimatePresence>
                </div></Item>
              ))}
            </Stagger>
            <div className="mt-6 text-center"><Link to="/faq" className="btn btn-ghost">All FAQs</Link></div>
          </div>
        </section>
      )}

      <RecentlyViewed className="section" contained />
      <InstagramFeed />
    </>
  );
}
