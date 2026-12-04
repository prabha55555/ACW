import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

/** One-time brand intro per browser session. Skipped for reduced-motion users. Never blocks input (pointer-events: none). */
export default function Intro() {
  const [show, setShow] = useState(() => {
    let reduce = false; try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { /* no media query support */ }
    let seen = false; try { seen = !!sessionStorage.getItem('aur.intro'); } catch { /* storage blocked: play the intro on every load */ }
    return !seen && !reduce;
  });
  useEffect(() => {
    if (!show) return;
    try { sessionStorage.setItem('aur.intro', '1'); } catch { /* storage unavailable */ }
    const t = setTimeout(() => setShow(false), 2800);
    return () => clearTimeout(t);
  }, [show]);
  return (
    <AnimatePresence>
      {show && (
        <motion.div key="intro" aria-hidden className="pointer-events-none fixed inset-0 z-[100] grid place-items-center bg-pearl"
          exit={{ y: '-100%', transition: { duration: 0.9, ease: [0.76, 0, 0.24, 1] } }}>
          <div className="flex flex-col items-center">
            <motion.img src="/logo-mark.png" alt="" className="h-24 w-auto drop-shadow-[0_18px_30px_rgba(229,35,45,.45)]"
              initial={{ scale: 0.6, opacity: 0, filter: 'blur(12px)' }} animate={{ scale: 1, opacity: 1, filter: 'blur(0px)' }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} />
            <motion.p className="text-shimmer mt-5 whitespace-nowrap font-display text-lg font-extrabold sm:text-2xl"
              initial={{ opacity: 0, letterSpacing: '0.02em' }} animate={{ opacity: 1, letterSpacing: '0.36em' }}
              transition={{ delay: 0.35, duration: 1.6, ease: [0.22, 1, 0.36, 1] }}>AURESON APPARELS</motion.p>
            <div className="mt-6 h-0.5 w-40 overflow-hidden rounded-full bg-ink/10">
              <motion.div className="h-full bg-brand-500" initial={{ x: '-100%' }} animate={{ x: 0 }} transition={{ duration: 1.5, ease: [0.65, 0, 0.35, 1] }} />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
