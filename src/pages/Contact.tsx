import { Instagram, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { PageHero } from '../components/ui';
import EnquiryForm from '../components/EnquiryForm';
import { Item, Reveal, Stagger } from '../components/motion';
import { useSite } from '../lib/content';

export default function Contact() {
  const SITE = useSite();
  const items = [
    { i: MessageCircle, t: 'WhatsApp', v: SITE.phone, h: SITE.wa('Hi Aureson Apparels!') },
    { i: Phone, t: 'Call', v: SITE.phone, h: `tel:+${SITE.whatsapp}` },
    { i: Mail, t: 'Email', v: SITE.email, h: `mailto:${SITE.email}` },
    { i: Instagram, t: 'Instagram', v: `@${SITE.instagram}`, h: `https://instagram.com/${SITE.instagram}` },
    { i: MapPin, t: 'Location', v: SITE.address, h: '' },
  ];
  return (
    <>
      <PageHero eyebrow="Contact" title="Let's talk">Reach us on WhatsApp, phone or email. Orders and quotations are confirmed on WhatsApp.</PageHero>
      <div className="container-x grid grid-cols-1 gap-8 pb-8 lg:grid-cols-[22rem_1fr]">
        <Stagger className="space-y-3">
          {items.map((x) => (
            <Item key={x.t}>
              {(() => { const body = (<><span className="btn-primary grid h-11 w-11 shrink-0 place-items-center rounded-2xl"><x.i size={20} /></span><span className="min-w-0 break-words"><span className="block text-xs uppercase tracking-wider text-ink-500">{x.t}</span><span className="font-semibold">{x.v}</span></span></>);
                return x.h ? <a href={x.h} target={x.h.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="gloss-card flex items-center gap-4 p-4"><span className="relative z-10 flex min-w-0 items-center gap-4">{body}</span></a>
                  : <div className="gloss-card flex items-center gap-4 p-4"><span className="relative z-10 flex min-w-0 items-center gap-4">{body}</span></div>; })()}
            </Item>
          ))}
        </Stagger>
        <Reveal><EnquiryForm kind="contact" title="Contact form" /></Reveal>
      </div>
    </>
  );
}
