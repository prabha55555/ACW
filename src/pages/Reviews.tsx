import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Play, Star } from 'lucide-react';
import { Empty, PageHero } from '../components/ui';
import { fetchReviews } from '../lib/api';
import type { Review } from '../lib/types';
import { useContent } from '../lib/content';

function Card({ r }: { r: Review }) {
  const [play, setPlay] = useState(false);
  return (
    <article className="gloss-card flex h-full w-[85%] shrink-0 snap-center flex-col sm:w-[48%] lg:w-[32%]">
      <div className="relative z-10 aspect-video bg-ink">
        {r.video_url && play ? <video src={r.video_url} controls autoPlay playsInline className="h-full w-full object-cover" /> : (
          <>
            {r.photo_url ? <img src={r.photo_url} alt={`${r.customer_name}`} loading="lazy" className="h-full w-full object-cover" /> : <div className="h-full w-full bg-lilac-200" />}
            {r.video_url && <button onClick={() => setPlay(true)} aria-label={`Play review from ${r.customer_name}`} className="absolute inset-0 grid place-items-center bg-ink/25 transition hover:bg-ink/10"><span className="btn-primary grid h-14 w-14 place-items-center rounded-full"><Play size={22} fill="currentColor" /></span></button>}
          </>
        )}
      </div>
      <div className="relative z-10 flex-1 p-5">
        {r.rating && <div className="flex gap-0.5 text-amber-500" role="img" aria-label={`${r.rating} out of 5`}>{Array.from({ length: r.rating }).map((_, i) => <Star key={i} size={14} fill="currentColor" />)}</div>}
        {r.text && <p className="mt-2 text-sm leading-relaxed text-ink-600">“{r.text}”</p>}
        <p className="mt-3 font-display text-sm font-semibold">{r.customer_name}</p>
      </div>
    </article>
  );
}

export default function Reviews() {
  const title = useContent('reviews_title');
  const [list, setList] = useState<Review[] | null>(null);
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => { fetchReviews().then(setList).catch(() => setList([])); }, []);
  const scroll = (d: number) => track.current?.scrollBy({ left: d * (track.current.clientWidth * 0.8), behavior: 'smooth' });
  return (
    <>
      <PageHero eyebrow="Reviews" title={title}>Real photos and videos from customers who gave us permission to share them.</PageHero>
      <div className="container-x pb-8">
        {list === null ? <div className="skeleton h-72" /> : list.length === 0 ? <Empty title="Reviews coming soon">Approved customer photos, videos and testimonials added from the admin dashboard will appear here.</Empty> : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div ref={track} className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4">{list.map((r) => <Card key={r.id} r={r} />)}</div>
            <div className="mt-4 flex justify-end gap-2"><button className="btn btn-ghost btn-sm !px-3" onClick={() => scroll(-1)} aria-label="Previous"><ChevronLeft size={18} /></button><button className="btn btn-ghost btn-sm !px-3" onClick={() => scroll(1)} aria-label="Next"><ChevronRight size={18} /></button></div>
          </motion.div>
        )}
      </div>
    </>
  );
}
