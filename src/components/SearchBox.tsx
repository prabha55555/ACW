import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useProducts } from '../lib/useProducts';
import { displayPrice } from '../lib/shopFilter';
import { inr } from '../lib/format';
import { lockScroll } from '../lib/smooth';

/** Header search: opens a panel with live product suggestions. Enter goes to /shop?q=… */
export default function SearchBox({ buttonClass = '' }: { buttonClass?: string }) {
  const [open, setOpen] = useState(false); const [q, setQ] = useState(''); const [hi, setHi] = useState(-1);
  const products = useProducts(); const nav = useNavigate(); const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (open) { lockScroll(true); setTimeout(() => input.current?.focus(), 60); } else { lockScroll(false); setQ(''); setHi(-1); } return () => lockScroll(false); }, [open]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); if (e.key === '/' && !/input|textarea|select/i.test((e.target as HTMLElement).tagName)) { e.preventDefault(); setOpen(true); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const results = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean); if (!words.length || !products) return [];
    return products.map((p) => {
      const name = p.name.toLowerCase(); const hay = [p.name, p.categories?.name, p.fabric].filter(Boolean).join(' ').toLowerCase();
      if (!words.every((w) => hay.includes(w))) return null;
      return { p, score: (name.startsWith(words[0]) ? 0 : 2) + (name.includes(words.join(' ')) ? 0 : 1) - Math.min(3, (p.sold_count ?? 0) / 50) };
    }).filter((x): x is { p: typeof products[number]; score: number } => !!x).sort((a, b) => a.score - b.score).slice(0, 6).map((x) => x.p);
  }, [q, products]);
  const go = (slug?: string) => { setOpen(false); nav(slug ? `/product/${slug}` : `/shop?q=${encodeURIComponent(q.trim())}`); };
  return (
    <>
      <button className={`btn btn-ghost btn-sm !px-3 ${buttonClass}`} onClick={() => setOpen(true)} aria-label="Search products"><Search size={18} /></button>
      <AnimatePresence>{open && (
        <motion.div className="fixed inset-0 z-[70] bg-ink/55 p-4 backdrop-blur-sm sm:pt-24" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
          <motion.div role="dialog" aria-modal="true" aria-label="Search" className="glass mx-auto mt-10 max-w-xl rounded-3xl p-4 sm:mt-0" initial={{ y: -20, opacity: 0, scale: 0.97 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -10, opacity: 0 }} onClick={(e) => e.stopPropagation()}>
            <form onSubmit={(e) => { e.preventDefault(); go(hi >= 0 ? results[hi]?.slug : undefined); }} className="flex items-center gap-3">
              <Search size={18} className="shrink-0 text-ink-500" />
              <input ref={input} className="w-full bg-transparent py-2 text-base outline-none" placeholder="Search tees, shorts, hoodies…" value={q} aria-label="Search products" role="combobox" aria-expanded={results.length > 0} aria-controls="search-results"
                onChange={(e) => { setQ(e.target.value); setHi(-1); }}
                onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(results.length - 1, h + 1)); } else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(-1, h - 1)); } }} />
              <button type="button" onClick={() => setOpen(false)} aria-label="Close search"><X size={18} /></button>
            </form>
            {q.trim() && (
              <ul id="search-results" role="listbox" className="mt-3 divide-y divide-ink/5 border-t border-ink/10">
                {results.map((p, i) => (
                  <li key={p.id} role="option" aria-selected={i === hi}>
                    <button type="button" onClick={() => go(p.slug)} onMouseEnter={() => setHi(i)} className={`flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition ${i === hi ? 'bg-cement-100' : ''}`}>
                      <span className="grid h-12 w-10 shrink-0 place-items-center overflow-hidden rounded-lg bg-pearl-100">{p.image_urls[0] ? <img src={p.image_urls[0]} alt="" className="h-full w-full object-cover" /> : <Search size={14} className="text-ink-400" />}</span>
                      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{p.name}</span><span className="block text-xs text-ink-500">{p.categories?.name}</span></span>
                      <span className="text-sm font-semibold">{inr(displayPrice(p))}</span>
                    </button>
                  </li>
                ))}
                <li><button type="button" onClick={() => go()} className="w-full px-2 py-3 text-left text-sm font-semibold text-brand-600">{results.length ? 'See all results' : products ? 'No matches. Search the shop for' : 'Search the shop for'} “{q.trim()}” →</button></li>
              </ul>
            )}
            {!q.trim() && <p className="mt-3 text-xs text-ink-500">Tip: press <kbd className="rounded bg-cement-100 px-1.5">/</kbd> anywhere to search.</p>}
          </motion.div>
        </motion.div>
      )}</AnimatePresence>
    </>
  );
}
