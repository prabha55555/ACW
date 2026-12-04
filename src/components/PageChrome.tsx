import { useRef } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';

/** Thin signal-red reading progress bar at the top of the page. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.3 });
  return <motion.div aria-hidden className="fixed inset-x-0 top-0 z-[90] h-[3px] origin-left bg-brand-500" style={{ scaleX }} />;
}

/** Silver curtain with a red leading edge that wipes up on every route change. Pointer-events none, so never blocks clicks. */
export function RouteCurtain({ routeKey }: { routeKey: string }) {
  const first = useRef(true);
  const skip = first.current; first.current = false;
  if (skip) return null;
  return (
    <>
      <motion.div key={`s-${routeKey}`} aria-hidden className="metal pointer-events-none fixed inset-0 z-[80] origin-top"
        initial={{ scaleY: 1 }} animate={{ scaleY: 0 }} transition={{ duration: 0.85, ease: [0.76, 0, 0.24, 1], delay: 0.08 }} />
      <motion.div key={`r-${routeKey}`} aria-hidden className="pointer-events-none fixed inset-0 z-[81] origin-top bg-brand-500"
        initial={{ scaleY: 1 }} animate={{ scaleY: 0 }} transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }} />
    </>
  );
}
