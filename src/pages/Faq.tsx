import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { PageHero } from '../components/ui';
import { useContentList } from '../lib/content';

export default function Faq() {
  const items = useContentList<{ q: string; a: string }>('faq_items');
  const [open, setOpen] = useState<number | null>(0);
  return (
    <>
      <PageHero eyebrow="FAQs" title="Questions, answered" />
      <div className="container-x max-w-3xl space-y-3 pb-8">
        {items.map(({ q, a }, i) => (
          <div key={`${i}-${q}`} className="glass overflow-hidden rounded-2xl">
            <h2><button className="flex w-full items-center justify-between gap-4 p-5 text-left font-display font-semibold" aria-expanded={open === i} aria-controls={`faq-${i}`} onClick={() => setOpen(open === i ? null : i)}>
              {q}<motion.span animate={{ rotate: open === i ? 45 : 0 }} className="shrink-0 text-brand-500"><Plus size={20} /></motion.span></button></h2>
            <AnimatePresence initial={false}>
              {open === i && <motion.div id={`faq-${i}`} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden"><p className="px-5 pb-5 text-ink-500">{a}</p></motion.div>}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </>
  );
}
