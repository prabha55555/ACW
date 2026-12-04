import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { PageHero, Empty } from '../components/ui';
import { priceCart, useCart, type CartLine } from '../lib/cart';
import { useAuth } from '../lib/auth';
import { callFunction, fetchSetting } from '../lib/api';
import { inr } from '../lib/format';
import { SITE } from '../lib/config';
import { lookupPincode } from '../lib/pincode';
import { track } from '../lib/analytics';
import { useSeo } from '../lib/seo';
import { computeShipping, DEFAULT_SHIPPING, INDIAN_STATES, type ShippingConfig } from '../../shared/shipping';

declare global { interface Window { Razorpay?: new (o: Record<string, unknown>) => { open: () => void; on: (e: string, cb: (r: unknown) => void) => void } } }

function loadRazorpay(): Promise<boolean> {
  return new Promise((res) => {
    if (window.Razorpay) return res(true);
    const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => res(true); s.onerror = () => res(false); document.body.appendChild(s);
  });
}
interface CreateRes { orderId: string; orderNumber: string; razorpayOrderId: string; amountPaise: number; keyId: string }

// Razorpay Checkout payment methods offered on the site. Cash on delivery is never offered.
// EMI and Pay Later only appear when they are switched on in the Razorpay dashboard and the order is eligible.
const RAZORPAY_METHODS = { upi: true, card: true, netbanking: true, wallet: true, emi: true, paylater: true };

export default function Checkout() {
  const cart = useCart();
  // "Buy now" passes just the one item in router state, so the cart itself is left alone.
  const buyNow = (useLocation().state as { buyNow?: CartLine } | null)?.buyNow ?? null;
  const direct = useMemo(() => (buyNow ? priceCart([buyNow]) : null), [buyNow]);
  const lines = useMemo(() => (buyNow ? [buyNow] : cart.lines), [buyNow, cart.lines]);
  const priced = direct ? direct.priced : cart.priced;
  const subtotal = direct ? direct.subtotal : cart.subtotal;
  const savings = direct ? direct.savings : cart.savings;
  const clear = () => { if (!buyNow) cart.clear(); };
  const { user, profile } = useAuth();
  const nav = useNavigate();
  const [cfg, setCfg] = useState<ShippingConfig>(DEFAULT_SHIPPING);
  const [f, setF] = useState({ name: '', phone: '', line1: '', line2: '', city: '', state: 'Tamil Nadu', pincode: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [code, setCode] = useState('');
  const [coupon, setCoupon] = useState<{ code: string; amount: number } | null>(null);
  const [cMsg, setCMsg] = useState('');

  useEffect(() => { fetchSetting<ShippingConfig>('shipping').then((v) => v && setCfg({ ...DEFAULT_SHIPPING, ...v })).catch(() => undefined); }, []);
  useEffect(() => { if (profile) setF((x) => ({ ...x, name: x.name || profile.full_name || '', phone: x.phone || profile.phone || '' })); }, [profile]);

  const shipping = useMemo(() => computeShipping(f.state, lines.map((l) => ({ quantity: l.quantity, weightGrams: l.weightGrams })), cfg), [f.state, lines, cfg]);
  const items = useMemo(() => lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })), [lines]);
  const applyCoupon = async () => {
    setCMsg('');
    if (!code.trim()) return;
    try {
      const r = await callFunction<{ valid: boolean; couponAmount: number; couponCode: string | null }>('validate-coupon', { items, state: f.state, couponCode: code.trim() });
      if (r.couponCode && r.couponAmount > 0) { setCoupon({ code: r.couponCode, amount: r.couponAmount }); setCMsg(`Coupon ${r.couponCode} applied.`); }
      else { setCoupon(null); setCMsg('This coupon gives no discount on your cart.'); }
    } catch (ex) { setCoupon(null); setCMsg((ex as Error).message); }
  };
  const discount = coupon?.amount ?? 0;
  const total = Math.max(0, subtotal - discount) + shipping;
  useSeo({ title: 'Checkout', noindex: true });
  const began = useRef(false);
  useEffect(() => { if (lines.length && !began.current) { began.current = true; track('begin_checkout', { value: subtotal, items: priced.map((l) => ({ id: l.productId, name: l.name, price: l.unit, quantity: l.quantity })) }); } }, [lines.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const [pinNote, setPinNote] = useState('');
  const onPin = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value.replace(/\D/g, '').slice(0, 6); setF((x) => ({ ...x, pincode: v })); setPinNote('');
    if (v.length === 6) { const i = await lookupPincode(v); if (!i) { setPinNote('We could not find this pincode. Please check it.'); return; } setF((x) => ({ ...x, pincode: v, state: i.state ?? x.state, city: x.city || i.city || '' })); if (i.state) setPinNote(`${i.city ? i.city + ', ' : ''}${i.state}`); }
  };
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  if (lines.length === 0) return <div className="container-x py-20"><h1 className="h-display text-center text-4xl">Checkout</h1><div className="mt-8"><Empty title="Your cart is empty"><Link to="/shop" className="btn btn-primary mt-4">Browse products</Link></Empty></div></div>;

  const pay = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const ok = await loadRazorpay();
      if (!ok) throw new Error('Could not load the payment window. Check your connection and retry.');
      // Server recalculates prices, stock and shipping; the amounts shown here are only a preview.
      const o = await callFunction<CreateRes>('create-razorpay-order', { items, address: f, couponCode: coupon?.code });
      const rz = new window.Razorpay!({
        key: o.keyId || SITE.razorpayKey, amount: o.amountPaise, currency: 'INR', name: 'Aureson Apparels', description: `Order ${o.orderNumber}`,
        order_id: o.razorpayOrderId, prefill: { name: f.name, email: user?.email, contact: f.phone }, theme: { color: '#e5232d' },
        method: RAZORPAY_METHODS, retry: { enabled: true, max_count: 3 }, timeout: 900, remember_customer: true,
        modal: { confirm_close: true, ondismiss: () => { setBusy(false); setErr('Payment was not completed. You can try again.'); } },
        handler: async (r: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          try {
            const v = await callFunction<{ status: string }>('verify-payment', { orderId: o.orderId, ...r });
            clear(); nav(`/order-success/${o.orderId}${v.status === 'pending' ? '?pending=1' : ''}`);
          } catch (ex) { setBusy(false); setErr((ex as Error).message); }
        },
      });
      rz.on('payment.failed', () => { setBusy(false); setErr('Payment failed. You have not been charged for a failed attempt — please try again.'); });
      rz.open();
    } catch (ex) { setBusy(false); setErr((ex as Error).message); }
  };

  return (
    <>
      <PageHero eyebrow="Checkout" title="Delivery & payment" />
      <form onSubmit={pay} className="container-x grid gap-8 pb-8 lg:grid-cols-[1fr_24rem]">
        <div className="glass grid gap-4 rounded-3xl p-6 sm:grid-cols-2 sm:p-8">
          <div className="sm:col-span-2"><label className="label" htmlFor="name">Full name</label><input id="name" required className="field" value={f.name} onChange={set('name')} autoComplete="name" /></div>
          <div><label className="label" htmlFor="phone">Phone / WhatsApp</label><input id="phone" required inputMode="tel" className="field" value={f.phone} onChange={set('phone')} autoComplete="tel" /></div>
          <div><label className="label" htmlFor="email">Email</label><input id="email" disabled className="field opacity-70" value={user?.email ?? ''} /></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="l1">Address line 1</label><input id="l1" required className="field" value={f.line1} onChange={set('line1')} autoComplete="address-line1" /></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="l2">Address line 2 (optional)</label><input id="l2" className="field" value={f.line2} onChange={set('line2')} autoComplete="address-line2" /></div>
          <div><label className="label" htmlFor="city">City</label><input id="city" required className="field" value={f.city} onChange={set('city')} autoComplete="address-level2" /></div>
          <div><label className="label" htmlFor="pin">Pincode</label><input id="pin" required pattern="\d{6}" inputMode="numeric" maxLength={6} className="field" value={f.pincode} onChange={onPin} autoComplete="postal-code" /><p role="status" className="mt-1 min-h-[1rem] text-xs text-ink-500">{pinNote}</p></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="state">State</label><select id="state" className="field" value={f.state} onChange={set('state')}>{INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}</select></div>
        </div>
        <aside className="glass h-fit rounded-3xl p-6 lg:sticky lg:top-28">
          <h2 className="font-display text-lg font-semibold">Summary</h2>
          {buyNow && <p className="mt-1 text-xs text-ink-500">Buy now: only this item is included. Your cart is unchanged.</p>}
          <ul className="mt-4 space-y-2 text-sm">{priced.map((l) => <li key={l.variantId} className="flex justify-between gap-3"><span className="text-ink-500">{l.name} ({l.color}/{l.size}) × {l.quantity}</span><span>{inr(l.lineTotal)}</span></li>)}</ul>
          <div className="mt-4 space-y-2 border-t border-ink/10 pt-4 text-sm">
            {savings > 0 && <div className="flex justify-between text-emerald-700"><span>Product savings</span><span>-{inr(savings)}</span></div>}
            <div className="flex justify-between"><span className="text-ink-500">Subtotal</span><span>{inr(subtotal)}</span></div>
            {discount > 0 && <div className="flex justify-between text-emerald-700"><span>Coupon {coupon?.code}</span><span>-{inr(discount)}</span></div>}
            <div className="flex justify-between"><span className="text-ink-500">Shipping ({f.state})</span><span>{inr(shipping)}</span></div>
            <div className="flex justify-between border-t border-ink/10 pt-3 font-display text-lg font-bold"><span>Total</span><span>{inr(total)}</span></div>
          </div>
          <div className="mt-4"><label className="label" htmlFor="coupon">Coupon code</label>
            <div className="flex gap-2"><input id="coupon" className="field uppercase" value={code} onChange={(e) => { setCode(e.target.value); setCoupon(null); }} placeholder="Enter code" /><button type="button" onClick={applyCoupon} className="btn btn-ghost btn-sm">Apply</button></div>
            <p role="status" className="mt-1 text-xs text-ink-500">{cMsg}</p></div>
          <div className="mt-4"><p className="label !mb-2">Pay securely with</p>
            <ul className="flex flex-wrap gap-2 text-xs font-semibold">{['UPI', 'Cards', 'Net banking', 'Wallets', 'EMI', 'Pay Later'].map((m) => <li key={m} className="rounded-full border border-ink/10 bg-cement-100 px-3 py-1.5">{m}</li>)}</ul></div>
          <p className="mt-3 text-xs text-ink-500">The final amount is confirmed securely on our server. EMI and Pay Later show only when your card or order is eligible. Cash on delivery is not available.</p>
          {err && <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">{err}</p>}
          <button disabled={busy} className="btn btn-primary mt-5 w-full">{busy ? 'Processing…' : `Pay ${inr(total)}`}</button>
        </aside>
      </form>
    </>
  );
}
