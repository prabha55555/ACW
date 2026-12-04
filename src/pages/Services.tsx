import { Link } from 'react-router-dom';
import { ArrowRight, Check, Layers, MessageCircle, Printer, Scissors, Shirt, Truck, Users } from 'lucide-react';
import { PageHero } from '../components/ui';
import { CountUp, Item, Reveal, Stagger } from '../components/motion';
import { SITE, waLink } from '../lib/config';

const SERVICES = [
  {
    icon: Printer, no: '01', title: 'Custom printing',
    text: 'Printing on T-shirts, polos and hoodies. Send your logo, artwork or team name and we make the print.',
    points: ['Logos, team names and event prints', 'Cotton, polyester, dry-fit and blended fabrics', 'Preview and quotation before production'],
    to: '/custom-tshirts', cta: 'Start a custom order',
  },
  {
    icon: Scissors, no: '02', title: 'Embroidery',
    text: 'Logos, names, crests and numbers stitched onto tees, hoodies and jackets. Good for uniforms and premium gifting.',
    points: ['Chest logos and names', 'Crests and monograms', 'Stitched on the same fabrics we stock'],
    to: '/custom-tshirts', cta: 'Ask about embroidery',
  },
  {
    icon: Users, no: '03', title: 'Bulk orders',
    text: 'For teams, schools, companies and sports clubs. One design across every size, with one quotation for the whole order.',
    points: [`Minimum ${SITE.moq} pcs`, 'Same design in all sizes', 'Team and staff uniforms'],
    to: '/bulk-enquiry', cta: 'Get a bulk quote',
  },
  {
    icon: Shirt, no: '04', title: 'Ready stock',
    text: 'Tees, comfort tees, tank tops, stringers, hoodies, jackets, shorts, hybrid and gym shorts and track pants, ready to ship.',
    points: ['Size charts in inches and cm', 'Gym and training wear', 'Dispatched from Tiruppur'],
    to: '/shop', cta: 'Browse the shop',
  },
  {
    icon: Layers, no: '05', title: 'Fabric & quality',
    text: 'Knitted in Tiruppur from 140 to 400 GSM, in more than 30 colours. Pick the fabric, weight and colour for your product.',
    points: ['Cotton, polyester, dry-fit and blended', '140 to 400 GSM', '30+ colours'],
    to: '/about', cta: 'About our factory',
  },
  {
    icon: Truck, no: '06', title: 'Delivery across India',
    text: 'Tamil Nadu ₹50 per kg. Rest of India ₹100 per parcel of up to 3 T-shirts. Worldwide shipping on request.',
    points: ['GST invoice with every shop order', 'Exact shipping shown at checkout', 'Tracking by email and WhatsApp'],
    to: '/shipping-policy', cta: 'Shipping policy',
  },
];

const STEPS = [
  { t: 'Share your design', d: 'Upload your logo, names and numbers. Pick fabric, colour, sizes and where the print goes.' },
  { t: 'Get a quotation', d: 'We reply on WhatsApp with pricing and a preview image of your design.' },
  { t: 'Approve & pay 50%', d: 'Approve the sample or preview, then pay a 50% advance to start production.' },
  { t: 'Made & delivered', d: 'Small orders dispatch in about a week. Larger runs depend on quantity and style.' },
];

export default function Services() {
  return (
    <>
      <PageHero eyebrow="Aureson Apparels · Tiruppur" title="Services">
        Custom printing, embroidery, bulk production, ready-stock gym wear and delivery across India, all from our Tiruppur knitwear unit.
      </PageHero>

      <section className="container-x pb-14" aria-label="What we offer">
        <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" gap={0.1}>
          {SERVICES.map((s) => (
            <Item key={s.no} className="h-full">
              <article className="gloss-card glass flex h-full flex-col rounded-3xl p-6 sm:p-7">
                <div className="flex items-center justify-between">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-500 text-white shadow-red">
                    <s.icon size={22} aria-hidden />
                  </span>
                  <span className="font-display text-sm font-semibold text-ink-400">{s.no}</span>
                </div>
                <h2 className="mt-6 font-display text-xl font-semibold">{s.title}</h2>
                <p className="mt-2 text-ink-500">{s.text}</p>
                <ul className="mt-5 space-y-2.5 text-sm text-ink-600">
                  {s.points.map((p) => (
                    <li key={p} className="flex gap-2.5">
                      <Check size={16} className="mt-0.5 shrink-0 text-brand-500" aria-hidden />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
                <Link to={s.to} className="mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-semibold text-brand-600 transition-all hover:gap-2.5">
                  {s.cta} <ArrowRight size={16} aria-hidden />
                </Link>
              </article>
            </Item>
          ))}
        </Stagger>
      </section>

      <section className="container-x pb-14" aria-label="Key facts">
        <Reveal>
          <div className="glass grid grid-cols-2 gap-6 rounded-3xl p-6 sm:grid-cols-4 sm:p-8">
            <div>
              <p className="font-display text-3xl font-extrabold">2022</p>
              <p className="mt-1 text-sm text-ink-500">Established</p>
            </div>
            <div>
              <p className="font-display text-3xl font-extrabold"><CountUp to={30} />+</p>
              <p className="mt-1 text-sm text-ink-500">Colours</p>
            </div>
            <div>
              <p className="font-display text-3xl font-extrabold">140–400</p>
              <p className="mt-1 text-sm text-ink-500">GSM fabrics</p>
            </div>
            <div>
              <p className="font-display text-3xl font-extrabold"><CountUp to={SITE.moq} /> pcs</p>
              <p className="mt-1 text-sm text-ink-500">Minimum bulk order</p>
            </div>
          </div>
        </Reveal>
      </section>

      <section className="container-x pb-14" aria-labelledby="services-process">
        <Reveal>
          <p className="eyebrow">How it works</p>
          <h2 id="services-process" className="h-display mt-2 text-3xl sm:text-4xl">From your design to your doorstep</h2>
        </Reveal>
        <Stagger className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4" gap={0.12}>
          {STEPS.map((s, i) => (
            <Item key={s.t}>
              <div className="relative h-full border-t border-ink/15 pt-6">
                <span className="absolute -top-px left-0 h-0.5 w-12 rounded-full bg-brand-500" aria-hidden />
                <p className="font-display text-5xl font-extrabold text-ink/10">{String(i + 1).padStart(2, '0')}</p>
                <h3 className="mt-3 font-display text-lg font-semibold">{s.t}</h3>
                <p className="mt-2 text-sm text-ink-500">{s.d}</p>
              </div>
            </Item>
          ))}
        </Stagger>
      </section>

      <section className="container-x pb-20" aria-label="Bulk orders">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] bg-ink p-8 text-white sm:p-12">
            <div className="max-w-2xl">
              <p className="eyebrow !text-white/60">Bulk orders</p>
              <h2 className="h-display mt-2 text-3xl text-white sm:text-4xl">Teams, schools and companies. From 30 pcs.</h2>
              <p className="mt-4 text-white/70">Send your design, sizes and quantities. We reply on WhatsApp with a quotation and a preview.</p>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/bulk-enquiry" className="btn btn-primary">Get a bulk quote</Link>
              <a href={waLink('Hi Aureson Apparels, I need a bulk quote.')} target="_blank" rel="noreferrer" className="btn !bg-white !text-[#1d2126] hover:!bg-cement-100">
                <MessageCircle size={18} aria-hidden /> Chat on WhatsApp
              </a>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
