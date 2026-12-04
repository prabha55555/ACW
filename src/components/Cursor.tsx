import { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { useFinePointer } from '../lib/pointer';

/** Soft follower ring for desktop mice. Grows over interactive elements. Hidden on touch and for reduced motion. */
export default function Cursor() {
  const fine = useFinePointer();
  const x = useMotionValue(-100); const y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 380, damping: 32, mass: 0.4 }); const sy = useSpring(y, { stiffness: 380, damping: 32, mass: 0.4 });
  const [big, setBig] = useState(false); const [vis, setVis] = useState(false);
  useEffect(() => {
    if (!fine) return;
    const move = (e: PointerEvent) => { x.set(e.clientX); y.set(e.clientY); setVis(true); setBig(!!(e.target as HTMLElement | null)?.closest('a,button,[role="button"],input,select,textarea,label')); };
    const leave = () => setVis(false);
    window.addEventListener('pointermove', move, { passive: true }); document.addEventListener('mouseleave', leave);
    return () => { window.removeEventListener('pointermove', move); document.removeEventListener('mouseleave', leave); };
  }, [fine, x, y]);
  if (!fine) return null;
  return (
    <>
      <motion.div aria-hidden className="pointer-events-none fixed left-0 top-0 z-[95] -ml-4 -mt-4 h-8 w-8 rounded-full border border-ink/40"
        style={{ x: sx, y: sy }} animate={{ scale: big ? 1.9 : 1, opacity: vis ? 1 : 0, backgroundColor: big ? 'rgba(229,35,45,0.12)' : 'rgba(255,255,255,0)' }} transition={{ duration: 0.25 }} />
      <motion.div aria-hidden className="pointer-events-none fixed left-0 top-0 z-[95] -ml-[3px] -mt-[3px] h-1.5 w-1.5 rounded-full bg-brand-500" style={{ x, y }} animate={{ opacity: vis ? 1 : 0 }} />
    </>
  );
}
