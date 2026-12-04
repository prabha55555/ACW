import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useContent } from './content';

declare global { interface Window { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void; fbq?: ((...a: unknown[]) => void) & { queue?: unknown[]; loaded?: boolean; callMethod?: (...a: unknown[]) => void; push?: unknown }; _fbq?: unknown } }
const CONSENT = 'aureson.consent.v1';
const GA_RE = /^G-[A-Z0-9]{4,14}$/; const PX_RE = /^\d{8,20}$/;
const FB_MAP: Record<string, string> = { view_item: 'ViewContent', add_to_cart: 'AddToCart', begin_checkout: 'InitiateCheckout', purchase: 'Purchase' };
let ready = false;

export interface TrackItem { id: string; name: string; price: number; quantity?: number }
/** Sends an ecommerce event to GA4 and the Meta Pixel, only after the visitor accepted tracking. Safe to call anywhere. */
export function track(event: 'view_item' | 'add_to_cart' | 'begin_checkout' | 'purchase', d: { value: number; items: TrackItem[]; transaction_id?: string }) {
  if (!ready) return;
  try {
    window.gtag?.('event', event, { currency: 'INR', value: d.value, transaction_id: d.transaction_id, items: d.items.map((i) => ({ item_id: i.id, item_name: i.name, price: i.price, quantity: i.quantity ?? 1 })) });
    const fb = FB_MAP[event];
    if (fb) window.fbq?.('track', fb, { currency: 'INR', value: d.value, content_ids: d.items.map((i) => i.id), content_type: 'product', num_items: d.items.reduce((s, i) => s + (i.quantity ?? 1), 0) });
  } catch { /* tracking must never break the shop */ }
}

function loadGa(id: string) {
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { (window.dataLayer as unknown[]).push(arguments); };
  window.gtag('js', new Date()); window.gtag('config', id, { send_page_view: false });
  const s = document.createElement('script'); s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`; document.head.appendChild(s);
}
function loadPixel(id: string) {
  if (window.fbq) return;
  const f = function (...a: unknown[]) { (f as any).callMethod ? (f as any).callMethod(...a) : (f as any).queue.push(a); } as any;
  f.push = f; f.loaded = true; f.queue = []; window.fbq = f; window._fbq = f;
  const s = document.createElement('script'); s.async = true; s.src = 'https://connect.facebook.net/en_US/fbevents.js'; document.head.appendChild(s);
  f('init', id);
}

/** Loads GA4 / Meta Pixel (IDs set in Admin → Site content) after consent, sends page views, and shows the consent bar. */
export default function Analytics() {
  const gaRaw = useContent('ga_measurement_id').trim(); const pxRaw = useContent('meta_pixel_id').trim();
  const ga = GA_RE.test(gaRaw) ? gaRaw : ''; const px = PX_RE.test(pxRaw) ? pxRaw : '';
  const [consent, setConsent] = useState<string | null>(() => { try { return localStorage.getItem(CONSENT); } catch { return null; } });
  const loc = useLocation();
  useEffect(() => {
    if (consent !== 'yes' || (!ga && !px) || loc.pathname.startsWith('/admin')) return;
    if (!ready) { if (ga) loadGa(ga); if (px) loadPixel(px); ready = true; }
    window.gtag?.('event', 'page_view', { page_path: loc.pathname + loc.search, page_title: document.title });
    window.fbq?.('track', 'PageView');
  }, [consent, ga, px, loc.pathname, loc.search]);
  const choose = (v: 'yes' | 'no') => { try { localStorage.setItem(CONSENT, v); } catch { /* ignore */ } setConsent(v); };
  if ((!ga && !px) || consent || loc.pathname.startsWith('/admin')) return null;
  return (
    <div role="dialog" aria-label="Cookie consent" className="glass fixed inset-x-3 bottom-3 z-[60] mx-auto flex max-w-xl flex-wrap items-center gap-3 rounded-2xl p-4 text-sm sm:bottom-5">
      <p className="min-w-[13rem] flex-1 text-ink-600">We use analytics cookies to see which products people like. Accept to help us improve the shop. <Link className="font-semibold text-brand-600 hover:underline" to="/cookies">Cookies policy</Link></p>
      <div className="flex gap-2"><button className="btn btn-ghost btn-sm" onClick={() => choose('no')}>Decline</button><button className="btn btn-primary btn-sm" onClick={() => choose('yes')}>Accept</button></div>
    </div>
  );
}
