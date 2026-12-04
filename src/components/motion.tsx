import { animate, motion, useInView, useMotionValue, useReducedMotion, useSpring, type Variants } from 'framer-motion';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useFinePointer } from '../lib/pointer';

const ease = [0.22, 1, 0.36, 1] as const;

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0, transition: { duration: 0.8, ease } },
};
export const stagger = (gap = 0.09, delay = 0): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: gap, delayChildren: delay } },
});

/** Scroll-triggered reveal. Uses opacity/transform only, so it never causes layout shift. */
export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const variants: Variants = {
    hidden: { opacity: 0, y: 28 },
    show: { opacity: 1, y: 0, transition: { duration: 0.8, ease, delay } },
  };
  return (
    <motion.div className={className} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }} variants={variants}>
      {children}
    </motion.div>
  );
}

/** Container that staggers its <Item> children when scrolled into view. */
export function Stagger({ children, className, gap = 0.09 }: { children: ReactNode; className?: string; gap?: number }) {
  return (
    <motion.div className={className} variants={stagger(gap)} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }}>
      {children}
    </motion.div>
  );
}
export function Item({ children, className }: { children: ReactNode; className?: string }) {
  return <motion.div className={className} variants={fadeUp}>{children}</motion.div>;
}

/** Heading that reveals one line at a time. The lines are measured from the real width, so the breaks match what the reader sees. */
export function SplitWords({ text, className, scroll = false }: { text: string; className?: string; scroll?: boolean }) {
  const host = useRef<HTMLSpanElement>(null);
  const probe = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const words = text.split(' ');
  const [lines, setLines] = useState<string[] | null>(null);
  useLayoutEffect(() => {
    const h = host.current, p = probe.current;
    if (!h || !p) return;
    const measure = () => {
      const rows: string[][] = []; let top = NaN;
      p.querySelectorAll<HTMLElement>('[data-w]').forEach((el, i) => {
        if (!(Math.abs(el.offsetTop - top) < 2)) { rows.push([]); top = el.offsetTop; }
        rows[rows.length - 1].push(words[i]);
      });
      const next = rows.map((r) => r.join(' '));
      setLines((prev) => (prev && prev.join('\n') === next.join('\n') ? prev : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(h);
    return () => ro.disconnect();
  }, [text]);
  const row = { hidden: { y: '110%' }, show: (i: number) => ({ y: '0%', transition: { duration: 0.9, ease, delay: i * 0.12 } }) } as Variants;
  return (
    <span ref={host} className={`relative block ${className ?? ''}`}>
      <span className="sr-only">{text}</span>
      <span ref={probe} aria-hidden className={`pointer-events-none invisible absolute inset-x-0 top-0 block ${className ?? ''}`}>
        {words.map((w, i) => <span key={i} data-w className="inline-block">{w}{i < words.length - 1 ? ' ' : ''}</span>)}
      </span>
      {lines ? lines.map((ln, i) => (
        <span key={i} aria-hidden className="block overflow-hidden pb-[0.12em] -mb-[0.12em]">
          <motion.span className="block" custom={i} variants={row} initial={reduce ? false : 'hidden'}
            {...(scroll ? { whileInView: 'show', viewport: { once: true, margin: '-40px' } } : { animate: 'show' })}>{ln}</motion.span>
        </span>
      )) : text}
    </span>
  );
}

/** Image with a curtain-style reveal and slow zoom settle. */
export function ImageReveal({ src, alt, className }: { src: string; alt: string; className?: string }) {
  return (
    <div className={`zoom-wrap relative ${className ?? ''}`}>
      <motion.img src={src} alt={alt} loading="lazy" decoding="async" className="h-full w-full object-cover"
        initial={{ scale: 1.15, opacity: 0 }} whileInView={{ scale: 1, opacity: 1 }} viewport={{ once: true }} transition={{ duration: 1.2, ease }} />
    </div>
  );
}

/** 3D tilt following the pointer (mouse only). Sets --mx/--my for the .glare overlay. */
export function Tilt({ children, className, max = 7 }: { children: ReactNode; className?: string; max?: number }) {
  const fine = useFinePointer();
  const rx = useMotionValue(0); const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 180, damping: 18, mass: 0.5 });
  const sry = useSpring(ry, { stiffness: 180, damping: 18, mass: 0.5 });
  return (
    <motion.div className={className} style={fine ? { rotateX: srx, rotateY: sry, transformPerspective: 1000 } : undefined}
      onPointerMove={fine ? (e) => {
        const el = e.currentTarget; const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width; const py = (e.clientY - r.top) / r.height;
        ry.set((px - 0.5) * max * 2); rx.set(-(py - 0.5) * max * 2);
        el.style.setProperty('--mx', `${px * 100}%`); el.style.setProperty('--my', `${py * 100}%`);
      } : undefined}
      onPointerLeave={fine ? () => { rx.set(0); ry.set(0); } : undefined}>
      {children}
    </motion.div>
  );
}

/** Pulls its child slightly toward the cursor (mouse only). */
export function Magnetic({ children, strength = 0.28, className }: { children: ReactNode; strength?: number; className?: string }) {
  const fine = useFinePointer();
  const x = useMotionValue(0); const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 16, mass: 0.4 }); const sy = useSpring(y, { stiffness: 220, damping: 16, mass: 0.4 });
  return (
    <motion.div className={`inline-block ${className ?? ''}`} style={fine ? { x: sx, y: sy } : undefined}
      onPointerMove={fine ? (e) => { const r = e.currentTarget.getBoundingClientRect(); x.set((e.clientX - (r.left + r.width / 2)) * strength); y.set((e.clientY - (r.top + r.height / 2)) * strength); } : undefined}
      onPointerLeave={fine ? () => { x.set(0); y.set(0); } : undefined}>
      {children}
    </motion.div>
  );
}

/** Number that counts up once when scrolled into view. Shows the final value if motion is reduced. */
export function CountUp({ to, duration = 1.6 }: { to: number; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!inView || reduce) return;
    const c = animate(0, to, { duration, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => { if (ref.current) ref.current.textContent = String(Math.round(v)); } });
    return () => c.stop();
  }, [inView, to, duration, reduce]);
  return <span ref={ref}>{to}</span>;
}
