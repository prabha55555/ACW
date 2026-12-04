import { Link } from 'react-router-dom';
import { Instagram, Mail, MapPin, Phone } from 'lucide-react';
import { Brand } from './Header';
import NewsletterForm from './NewsletterForm';
import { useSite, useContent } from '../lib/content';

export default function Footer() {
  const site = useSite(); const blurb = useContent('footer_blurb');
  return (
    <footer className="relative mt-24 overflow-hidden bg-lilac-100 text-ink">
      <div className="container-x relative grid grid-cols-1 gap-10 py-16 md:grid-cols-4">
        <div className="md:col-span-4 rounded-3xl border border-ink/10 bg-white/80 p-6 md:p-8"><div className="mx-auto max-w-xl"><NewsletterForm /></div></div>
        <div className="md:col-span-1">
          <Brand />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-500">{blurb}</p>
        </div>
        <div>
          <h3 className="font-display text-sm font-semibold uppercase tracking-widest text-ink">Shop</h3>
          <ul className="mt-4 space-y-2 text-sm text-ink-500">
            <li><Link className="hover:text-brand-600" to="/shop">All products</Link></li>
            <li><Link className="hover:text-brand-600" to="/custom-tshirts">Custom T-shirts</Link></li>
            <li><Link className="hover:text-brand-600" to="/bulk-enquiry">Bulk enquiry</Link></li>
            <li><Link className="hover:text-brand-600" to="/orders">Track order</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="font-display text-sm font-semibold uppercase tracking-widest text-ink">Company</h3>
          <ul className="mt-4 space-y-2 text-sm text-ink-500">
            <li><Link className="hover:text-brand-600" to="/services">Services</Link></li>
            <li><Link className="hover:text-brand-600" to="/about">About us</Link></li>
            <li><Link className="hover:text-brand-600" to="/reviews">Reviews</Link></li>
            <li><Link className="hover:text-brand-600" to="/faq">FAQs</Link></li>
            <li><Link className="hover:text-brand-600" to="/contact">Contact</Link></li>
            <li><Link className="hover:text-brand-600" to="/shipping-policy">Shipping policy</Link></li>
            <li><Link className="hover:text-brand-600" to="/returns-policy">Returns & refunds</Link></li>
            <li><Link className="hover:text-brand-600" to="/privacy-policy">Privacy policy</Link></li>
            <li><Link className="hover:text-brand-600" to="/terms">Terms & conditions</Link></li>
            <li><Link className="hover:text-brand-600" to="/cookies">Cookies policy</Link></li>
            <li><Link className="hover:text-brand-600" to="/staff-login">Staff login</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="font-display text-sm font-semibold uppercase tracking-widest text-ink">Get in touch</h3>
          <ul className="mt-4 space-y-3 text-sm text-ink-500">
            <li className="flex gap-2"><MapPin size={16} className="mt-0.5 shrink-0 text-brand-500" />{site.address}</li>
            <li className="flex gap-2"><Phone size={16} className="mt-0.5 shrink-0 text-brand-500" /><a className="hover:text-brand-600" href={`tel:+${site.whatsapp}`}>{site.phone}</a></li>
            <li className="flex gap-2"><Mail size={16} className="mt-0.5 shrink-0 text-brand-500" /><a className="min-w-0 break-all hover:text-brand-600" href={`mailto:${site.email}`}>{site.email}</a></li>
            <li className="flex gap-2"><Instagram size={16} className="mt-0.5 shrink-0 text-brand-500" /><a className="hover:text-brand-600" href={`https://instagram.com/${site.instagram}`} target="_blank" rel="noreferrer">@{site.instagram}</a></li>
          </ul>
          <a href={site.wa('Hi Aureson Apparels, I have an enquiry.')} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm mt-5">Chat on WhatsApp</a>
          {site.indiamart && <a href={site.indiamart} target="_blank" rel="noreferrer" className="btn glass-dark btn-sm mt-3 text-ink">Find us on IndiaMART</a>}
        </div>
      </div>
      <div className="relative border-t border-ink/10 py-5 text-center text-xs text-ink-500">© {new Date().getFullYear()} Aureson Apparels. All rights reserved. · Online payments only (UPI, cards, net banking).</div>
    </footer>
  );
}
