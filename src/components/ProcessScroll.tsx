import { useRef } from 'react';
import { motion, useScroll, useSpring, useTransform, type MotionValue } from 'framer-motion';
import { Item, Reveal, Stagger } from './motion';

const STEPS = [
  { t: 'Share your design', d: 'Upload your logo, names and numbers. Pick fabric, colour, sizes and where the print goes.' },
  { t: 'Get a quotation', d: 'We reply on WhatsApp with pricing and a preview image of your design.' },
  { t: 'Approve & pay 50%', d: 'Approve the sample or preview, then pay a 50% advance to start production.' },
  { t: 'Made & delivered', d: 'Small orders dispatch in about a week. Larger runs depend on quantity and style.' },
];
function StepLayer({ i, n, p, children, className }: { i: number; n: number; p: MotionValue<number>; children: React.ReactNode; className?: string }) {
  const s = i / n; const e = (i + 1) / n; const g = 0.05;
  const first = i === 0; const last = i === n - 1;
  const opacity = useTransform(p, first ? [0, e - g, e] : last ? [s - g, s + 0.02, 1] : [s - g, s + 0.02, e - g, e], first ? [1, 1, 0] : last ? [0, 1, 1] : [0, 1, 1, 0]);
  const y = useTransform(p, first ? [0, e - g, e] : last ? [s - g, s + 0.02, 1] : [s - g, s + 0.02, e - g, e], first ? [0, 0, -36] : last ? [36, 0, 0] : [36, 0, 0, -36]);
  return <motion.div style={{ opacity, y }} className={className}>{children}</motion.div>;
}

/** Desktop: pinned section whose steps change as you scroll. Mobile: simple stacked list. */
export default function ProcessScroll() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 24, mass: 0.4 });
  const fill = useTransform(p, [0, 1], ['0%', '100%']);
  return (
    <>
      <section ref={ref} className="relative hidden md:block" style={{ height: `${STEPS.length * 75}vh` }} aria-label="How custom orders work">
        <div className="sticky top-0 grid h-dvh items-center overflow-hidden">
          <div className="container-x grid items-center gap-14 lg:grid-cols-[1fr_1.05fr]">
            <div>
              <p className="eyebrow">How it works</p>
              <h2 className="h-display mt-3 text-4xl">From idea to doorstep</h2>
              <div className="relative mt-10 min-h-[13rem]">
                {STEPS.map((s, i) => (
                  <StepLayer key={s.t} i={i} n={STEPS.length} p={p} className="absolute inset-0">
                    <p className="font-display text-sm font-semibold uppercase tracking-widest text-brand-500">Step {i + 1} of {STEPS.length}</p>
                    <h3 className="mt-2 font-display text-3xl font-bold">{s.t}</h3>
                    <p className="mt-3 max-w-md text-lg leading-relaxed text-ink-500">{s.d}</p>
                  </StepLayer>
                ))}
              </div>
              <div className="mt-6 h-1 w-full max-w-md overflow-hidden rounded-full bg-ink/10"><motion.div className="h-full rounded-full bg-brand-500" style={{ width: fill }} /></div>
            </div>
            <div className="glass relative aspect-square max-w-md justify-self-center overflow-hidden rounded-[2.5rem] lg:max-w-none">
              <div className="aurora -right-10 -top-10 h-64 w-64 bg-brand-500/25" />
              {STEPS.map((s, i) => (
                <StepLayer key={s.t} i={i} n={STEPS.length} p={p} className="absolute inset-0 grid place-items-center">
                  <span className="font-display text-[11rem] font-extrabold leading-none tracking-tighter text-ink/90 [text-shadow:0_2px_0_rgba(255,255,255,.9)]">0{i + 1}</span>
                </StepLayer>
              ))}
            </div>
          </div>
        </div>
      </section>
      <section className="section md:hidden">
        <div className="container-x">
          <Reveal><p className="eyebrow">How it works</p><h2 className="h-display mt-3 text-3xl">From idea to doorstep</h2></Reveal>
          <Stagger className="mt-8 space-y-4">
            {STEPS.map((s, i) => (
              <Item key={s.t}><div className="gloss-card p-6"><div className="relative z-10 flex gap-4"><span className="btn-primary grid h-11 w-11 shrink-0 place-items-center rounded-full font-display font-bold">{i + 1}</span><div><h3 className="font-display font-semibold">{s.t}</h3><p className="mt-1 text-sm text-ink-500">{s.d}</p></div></div></div></Item>
            ))}
          </Stagger>
        </div>
      </section>
    </>
  );
}

