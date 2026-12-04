import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { callFunction, fetchSetting } from '../../lib/api';
import { lookupPincode } from '../../lib/pincode';
import { inr } from '../../lib/format';
import { cleanTiers, priceLines } from '../../../shared/pricing';
import { computeShipping, DEFAULT_SHIPPING, INDIAN_STATES, type ShippingConfig } from '../../../shared/shipping';

interface V { id: string; size: string; color: string; stock: number; price_override: number | null }
interface P { id: string; name: string; price: number; discount_percent: number; bulk_tiers: unknown; made_to_order: boolean; weight_grams: number; product_variants: V[] }
interface Line { productId: string; variantId: string; qty: number; price: string }
const blankLine = (): Line => ({ productId: '', variantId: '', qty: 1, price: '' });

export default function AdminManualOrder() {
  const [prods, setProds] = useState<P[]>([]); const [cfg, setCfg] = useState<ShippingConfig>(DEFAULT_SHIPPING);
  const [c, setC] = useState({ name: '', phone: '', email: '', line1: '', line2: '', city: '', state: 'Tamil Nadu', pincode: '' });
  const [lines, setLines] = useState<Line[]>([blankLine()]);
  const [o, setO] = useState({ status: 'paid', method: 'cash', discount: '', shipping: '', note: '', sendEmail: false });
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [done, setDone] = useState<{ id: string; num: string } | null>(null);
  useEffect(() => {
    supabase.from('products').select('id,name,price,discount_percent,bulk_tiers,made_to_order,weight_grams,product_variants(id,size,color,stock,price_override)').eq('is_active', true).order('name').then(({ data }) => setProds((data ?? []) as unknown as P[]));
    fetchSetting<ShippingConfig>('shipping').then((v) => v && setCfg({ ...DEFAULT_SHIPPING, ...v })).catch(() => undefined);
  }, []);
  const prod = (id: string) => prods.find((p) => p.id === id); const variant = (l: Line) => prod(l.productId)?.product_variants.find((v) => v.id === l.variantId);
  const valid = lines.filter((l) => variant(l) && l.qty >= 1);
  const calc = useMemo(() => {
    const priced = priceLines(valid.map((l) => { const p = prod(l.productId)!; const v = variant(l)!; return { productId: p.id, basePrice: Number(v.price_override ?? p.price), quantity: l.qty, discount_percent: Number(p.discount_percent) || 0, bulk_tiers: cleanTiers(p.bulk_tiers) }; }));
    const rows = valid.map((l, i) => ({ unit: l.price !== '' ? Number(l.price) || 0 : priced.lines[i].unit, qty: l.qty }));
    const subtotal = Math.round(rows.reduce((s, r) => s + r.unit * r.qty, 0) * 100) / 100;
    const disc = Math.min(subtotal, Math.max(0, Number(o.discount) || 0));
    const ship = o.shipping !== '' ? Math.max(0, Number(o.shipping) || 0) : computeShipping(c.state, valid.map((l) => ({ quantity: l.qty, weightGrams: prod(l.productId)!.weight_grams })), cfg);
    return { rows, subtotal, disc, ship, total: Math.round((subtotal - disc + ship) * 100) / 100 };
  }, [lines, o.discount, o.shipping, c.state, cfg, prods]); // eslint-disable-line react-hooks/exhaustive-deps
  const setLine = (i: number, patch: Partial<Line>) => setLines((ls) => ls.map((l, n) => (n === i ? { ...l, ...patch } : l)));
  const onPin = async (v: string) => { v = v.replace(/\D/g, '').slice(0, 6); setC((x) => ({ ...x, pincode: v })); if (v.length === 6) { const i = await lookupPincode(v); if (i) setC((x) => ({ ...x, state: i.state ?? x.state, city: x.city || i.city || '' })); } };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); if (!valid.length) { setErr('Add at least one item with a colour and size.'); return; }
    setBusy(true);
    try {
      const r = await callFunction<{ id: string; orderNumber: string }>('admin-create-order', { name: c.name, phone: c.phone, email: c.email, address: { line1: c.line1, line2: c.line2, city: c.city, state: c.state, pincode: c.pincode }, status: o.status, paymentMethod: o.method, discount: o.discount, shipping: o.shipping, note: o.note, sendEmail: o.sendEmail,
        items: valid.map((l) => ({ variantId: l.variantId, quantity: l.qty, unitPrice: l.price })) });
      setDone({ id: r.id, num: r.orderNumber });
    } catch (ex) { setErr((ex as Error).message); } finally { setBusy(false); }
  };
  if (done) return (<div className="max-w-xl"><h1 className="h-display text-3xl">Order created</h1><p className="mt-3 text-ink-600">Order <strong>{done.num}</strong> was recorded{o.status !== 'pending_payment' ? ', stock was reduced and an invoice number was issued' : ''}.</p>
    <div className="mt-5 flex flex-wrap gap-3"><Link to="/admin/orders" className="btn btn-primary">View orders</Link>{o.status !== 'pending_payment' && <Link to={`/invoice/${done.id}`} className="btn btn-ghost">Open invoice</Link>}<button className="btn btn-ghost" onClick={() => { setDone(null); setLines([blankLine()]); setC({ name: '', phone: '', email: '', line1: '', line2: '', city: '', state: 'Tamil Nadu', pincode: '' }); }}>Create another</button></div></div>);
  return (
    <form onSubmit={submit} className="max-w-4xl space-y-5"><h1 className="h-display text-3xl">New manual order</h1>
      <p className="text-sm text-ink-500">For phone, WhatsApp or counter sales of shop products. Custom and bulk jobs stay in Enquiries. Stock is reduced straight away unless the order is “awaiting payment”.</p>
      <section className="glass grid gap-4 rounded-2xl p-5 sm:grid-cols-2"><h2 className="font-display font-semibold sm:col-span-2">Customer</h2>
        <div><label className="label" htmlFor="m-n">Name *</label><input id="m-n" required className="field" value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} /></div>
        <div><label className="label" htmlFor="m-p">Phone *</label><input id="m-p" required inputMode="tel" className="field" value={c.phone} onChange={(e) => setC({ ...c, phone: e.target.value })} /></div>
        <div><label className="label" htmlFor="m-e">Email (for the invoice mail)</label><input id="m-e" type="email" className="field" value={c.email} onChange={(e) => setC({ ...c, email: e.target.value })} /></div>
        <div><label className="label" htmlFor="m-pin">Pincode *</label><input id="m-pin" required inputMode="numeric" className="field" value={c.pincode} onChange={(e) => onPin(e.target.value)} /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="m-l1">Address *</label><input id="m-l1" required className="field" value={c.line1} onChange={(e) => setC({ ...c, line1: e.target.value })} /></div>
        <div><label className="label" htmlFor="m-l2">Address line 2</label><input id="m-l2" className="field" value={c.line2} onChange={(e) => setC({ ...c, line2: e.target.value })} /></div>
        <div><label className="label" htmlFor="m-c">City *</label><input id="m-c" required className="field" value={c.city} onChange={(e) => setC({ ...c, city: e.target.value })} /></div>
        <div><label className="label" htmlFor="m-s">State *</label><select id="m-s" className="field" value={c.state} onChange={(e) => setC({ ...c, state: e.target.value })}>{INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}</select></div>
      </section>
      <section className="glass rounded-2xl p-5"><div className="flex items-center justify-between"><h2 className="font-display font-semibold">Items</h2><button type="button" className="btn btn-ghost btn-sm" onClick={() => setLines((l) => [...l, blankLine()])}><Plus size={14} /> Add item</button></div>
        <div className="mt-3 space-y-3">{lines.map((l, i) => { const p = prod(l.productId); const v = variant(l); return (
          <div key={i} className="grid items-end gap-2 sm:grid-cols-[1.4fr_1.2fr_5rem_6.5rem_auto]">
            <div><label className="label" htmlFor="adminmanualorder-f1">Product</label><select id="adminmanualorder-f1" className="field !py-2" value={l.productId} onChange={(e) => setLine(i, { productId: e.target.value, variantId: '' })}><option value="">Select…</option>{prods.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
            <div><label className="label" htmlFor="adminmanualorder-f2">Colour / size</label><select id="adminmanualorder-f2" className="field !py-2" value={l.variantId} disabled={!p} onChange={(e) => setLine(i, { variantId: e.target.value })}><option value="">Select…</option>{p?.product_variants.map((x) => <option key={x.id} value={x.id}>{x.color} / {x.size}{p.made_to_order ? '' : ` (${x.stock} in stock)`}</option>)}</select></div>
            <div><label className="label" htmlFor="adminmanualorder-f3">Qty</label><input id="adminmanualorder-f3" type="number" min={1} className="field !py-2" value={l.qty} onChange={(e) => setLine(i, { qty: Math.max(1, Number(e.target.value)) })} /></div>
            <div><label className="label" htmlFor="adminmanualorder-f4">₹ each</label><input id="adminmanualorder-f4" type="number" min={0} step="0.01" className="field !py-2" placeholder={v ? String(calc.rows[valid.indexOf(l)]?.unit ?? '') : ''} value={l.price} onChange={(e) => setLine(i, { price: e.target.value })} aria-label="Unit price override" /></div>
            <button type="button" aria-label="Remove item" className="p-2 text-ink-400 hover:text-brand-600" onClick={() => setLines((ls) => (ls.length > 1 ? ls.filter((_, n) => n !== i) : ls))}><Trash2 size={16} /></button>
            {v && !p!.made_to_order && l.qty > v.stock && <p className="text-xs text-brand-600 sm:col-span-5">Only {v.stock} in stock: saving will be refused.</p>}
          </div>); })}</div>
        <p className="mt-2 text-xs text-ink-500">Leave “₹ each” empty to use the shop price with its discounts. Type a price to override.</p></section>
      <section className="glass grid gap-4 rounded-2xl p-5 sm:grid-cols-2"><h2 className="font-display font-semibold sm:col-span-2">Payment</h2>
        <div><label className="label" htmlFor="m-st">Order status</label><select id="m-st" className="field" value={o.status} onChange={(e) => setO({ ...o, status: e.target.value })}><option value="paid">Paid</option><option value="processing">Processing</option><option value="shipped">Shipped</option><option value="delivered">Delivered</option><option value="pending_payment">Awaiting payment</option></select></div>
        <div><label className="label" htmlFor="m-me">Paid by</label><select id="m-me" className="field" value={o.method} onChange={(e) => setO({ ...o, method: e.target.value })}><option value="cash">Cash</option><option value="upi">UPI (direct)</option><option value="bank">Bank transfer</option><option value="cod">Cash on delivery</option><option value="other">Other</option></select></div>
        <div><label className="label" htmlFor="m-d">Extra discount ₹</label><input id="m-d" type="number" min={0} className="field" value={o.discount} onChange={(e) => setO({ ...o, discount: e.target.value })} /></div>
        <div><label className="label" htmlFor="m-sh">Shipping ₹ (blank = automatic)</label><input id="m-sh" type="number" min={0} className="field" placeholder={String(calc.ship)} value={o.shipping} onChange={(e) => setO({ ...o, shipping: e.target.value })} /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="m-no">Internal note</label><textarea id="m-no" rows={2} className="field" maxLength={500} value={o.note} onChange={(e) => setO({ ...o, note: e.target.value })} /></div>
        <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={o.sendEmail} disabled={!c.email} onChange={(e) => setO({ ...o, sendEmail: e.target.checked })} /> Email the order summary to the customer</label>
      </section>
      <section className="gloss-card"><div className="relative z-10 flex flex-wrap items-end justify-between gap-4 p-5"><dl className="space-y-1 text-sm"><div className="flex gap-6"><dt className="w-24 text-ink-500">Items</dt><dd>{inr(calc.subtotal)}</dd></div>{calc.disc > 0 && <div className="flex gap-6"><dt className="w-24 text-ink-500">Discount</dt><dd>-{inr(calc.disc)}</dd></div>}<div className="flex gap-6"><dt className="w-24 text-ink-500">Shipping</dt><dd>{inr(calc.ship)}</dd></div><div className="flex gap-6 font-display text-xl font-bold"><dt className="w-24">Total</dt><dd>{inr(calc.total)}</dd></div></dl>
        <div className="text-right">{err && <p role="alert" className="mb-2 rounded-xl bg-red-50 p-2 text-sm text-red-700">{err}</p>}<button disabled={busy} className="btn btn-primary">{busy ? 'Saving…' : 'Create order'}</button></div></div></section>
    </form>
  );
}
