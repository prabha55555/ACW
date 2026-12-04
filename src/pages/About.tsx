import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { User } from 'lucide-react';
import { PageHero } from '../components/ui';
import { Item, Reveal, Stagger, Tilt, fadeUp, stagger } from '../components/motion';
import { SITE } from '../lib/config';
import { useContent } from '../lib/content';

/** The founder photo sits centred in a circle; it drifts slightly against the scroll and tilts with the pointer (mouse only). */
function FounderPhoto({ name, img, initials }: { name: string; img: string; initials: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [16, -16]);
  return (
    <div ref={ref} className="mx-auto w-44 sm:w-52 md:w-60">
      <motion.div style={{ y }}>
        <Tilt max={6}>
          <div className="relative aspect-square overflow-hidden rounded-full border-4 border-white bg-cement-300 shadow-xl ring-2 ring-brand-500/30">
            {img
              ? <img src={img} alt={name || 'Founder'} className="h-full w-full object-cover" style={{ objectPosition: '50% 30%' }} loading="lazy" />
              : <div aria-hidden="true" className="grid h-full w-full place-items-center font-display text-5xl font-bold text-ink-600">{initials || <User className="h-1/2 w-1/2 text-ink-500" strokeWidth={1.5} />}</div>}
            <span aria-hidden="true" className="founder-sheen pointer-events-none absolute inset-0 rounded-full" />
          </div>
        </Tilt>
      </motion.div>
    </div>
  );
}

export default function About() {
  const c = { title: useContent('about_title'), intro: useContent('about_intro'), p1: useContent('about_p1'), p2: useContent('about_p2'), p3: useContent('about_p3'), img: useContent('about_image') };
  const f = {
    title: useContent('founder_title'), name: useContent('founder_name').trim(), role: useContent('founder_role'), img: useContent('founder_image'),
    points: useContent('founder_points').split('\n').map((s) => s.trim()).filter(Boolean),
  };
  const initials = f.name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const stats = [['2022', 'Established'], ['30+', 'Colours'], ['140–400', 'GSM fabrics'], [`${SITE.moq} pcs`, 'Minimum bulk order']];
  return (
    <>
      <PageHero eyebrow="About us" title={c.title}>{c.intro}</PageHero>
      <div className="container-x grid items-center gap-10 pb-8 lg:grid-cols-2">
        <Reveal>
          <div className="space-y-4 leading-relaxed text-ink-600">
            <p>{c.p1}</p><p>{c.p2}</p><p>{c.p3}</p>
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <Tilt max={5}>
            <div className="glass grid place-items-center rounded-[2.5rem] p-10"><img src={c.img} alt="Aureson — Be sportive" className="about-float w-full max-w-xs" loading="lazy" /></div>
          </Tilt>
        </Reveal>
      </div>
      <section aria-labelledby="founder-heading" className="container-x py-10 sm:py-14">
        <Reveal>
          <div className="flex flex-col items-center text-center">
            <FounderPhoto name={f.name} img={f.img} initials={initials} />
            <p className="eyebrow mt-8">{f.title}</p>
            <h2 id="founder-heading" className="h-display mt-2 text-3xl sm:text-4xl">
              {f.name ? <span className="founder-shimmer">{f.name}</span> : <span className="sr-only">{f.title}</span>}
            </h2>
            <motion.span aria-hidden="true" className="mt-4 block h-0.5 w-16 origin-center rounded-full bg-brand-500" initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} />
            {f.role && <motion.p className="mt-2 font-semibold" initial={{ opacity: 0, y: 8 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: 0.2 }}><span className="founder-shimmer text-brand-500">{f.role}</span></motion.p>}
            {f.points.length > 0 && (
              <motion.ul className="mx-auto mt-6 w-full max-w-2xl space-y-3 text-left leading-relaxed text-ink-600" variants={stagger(0.08)} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }}>
                {f.points.map((p, i) => (
                  <motion.li key={i} variants={fadeUp} className="flex gap-3"><span aria-hidden="true" className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" /><span>{p}</span></motion.li>
                ))}
              </motion.ul>
            )}
          </div>
        </Reveal>
      </section>
      <Stagger className="container-x grid grid-cols-2 gap-4 py-8 lg:grid-cols-4">
        {stats.map(([a, b]) => <Item key={b}><div className="gloss-card p-6 text-center"><div className="relative z-10"><div className="font-display text-3xl font-bold text-brand-500">{a}</div><div className="mt-1 text-sm text-ink-500">{b}</div></div></div></Item>)}
      </Stagger>
    </>
  );
}
