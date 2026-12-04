import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { callFunction } from '../../lib/api';
import { supabase } from '../../lib/supabase';
import type { Order, OrderStatus } from '../../lib/types';
import { dateFmt, inr, STATUS_LABEL } from '../../lib/format';

const customerWa = (o: Order) => {
  const d = o.shipping_address.phone.replace(/\D/g, '');
  const num = d.length === 10 ? `91${d}` : d;
  return `https://wa.me/${num}?text=${encodeURIComponent(`Hi ${o.shipping_address.name}, update on your Aureson order ${o.order_number}: ${STATUS_LABEL[o.status]}.`)}`;
};

const STATUSES: OrderStatus[] = ['pending_payment', 'expired', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'];
/** The database writes these words into the internal note when a payment needs a human decision. */
const needsAttention = (o: Order) => /OVERSOLD|COUPON LIMIT|PAID AFTER CANCEL/.test(o.admin_note ?? '');

export default function AdminOrders() {
  const [rows, setRows] = useState<Order[] | null>(null);
  const [filter, setFilter] = useState('all'); const [open, setOpen] = useState<string | null>(null); const [msg, setMsg] = useState('');
  const [refundAmt, setRefundAmt] = useState<Record<string, string>>({});
  const load = () => supabase.from('orders').select('*, order_items(*), payments(status,razorpay_payment_id,amount_paise,refunded_paise)').order('created_at', { ascending: false }).limit(200).then(({ data }) => setRows((data ?? []) as Order[]));
  useEffect(() => { load(); }, []);
  const update = async (id: string, patch: Partial<Order>) => {
    const { error } = await supabase.from('orders').update(patch).eq('id', id);
    setMsg(error ? (/out_of_stock/.test(error.message) ? 'Not enough stock to move this order to a paid status.' : 'Update failed (admin permission required).') : 'Saved ✓'); load();
  };
  const refund = async (o: Order) => {
    const amt = (refundAmt[o.id] ?? '').trim();
    if (!window.confirm(amt ? `Refund ₹${amt} to the customer through Razorpay?` : `Refund the full remaining amount of order ${o.order_number} through Razorpay?`)) return;
    try {
      const r = await callFunction<{ razorpayStatus: string; state: string }>('refund-order', { orderId: o.id, amount: amt || undefined });
      setMsg(r.state === 'refunded' ? 'Refunded ✓ Order moved to Refunded and stock restored.' : r.state === 'partial' ? 'Partial refund done ✓' : 'Refund started ✓ The order updates when Razorpay confirms it.');
      setRefundAmt((x) => ({ ...x, [o.id]: '' })); load();
    } catch (ex) { setMsg((ex as Error).message); }
  };
  const email = async (id: string) => {
    try { const r = await callFunction<{ sent: boolean }>('notify-order-status', { orderId: id }); setMsg(r.sent ? 'Email sent ✓' : 'No email sent (no customer email, status has no template, or mail not configured).'); } catch (ex) { setMsg((ex as Error).message); }
  };
  const list = (rows ?? []).filter((o) => filter === 'all' || o.status === filter);
  return (
    <div><h1 className="h-display text-3xl">Orders</h1>
      <div className="mt-4 flex flex-wrap gap-2"><select className="field w-52" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter"><option value="all">All statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select><span role="status" className="self-center text-sm text-brand-600">{msg}</span></div>
      <div className="mt-5 space-y-3">
        {!rows && <div className="skeleton h-24" />}
        {list.map((o) => (
          <div key={o.id} className="glass rounded-2xl p-4">
            <button className="flex w-full flex-wrap items-center justify-between gap-2 text-left" onClick={() => setOpen(open === o.id ? null : o.id)} aria-expanded={open === o.id}>
              <span><strong>{o.order_number}</strong>{o.source === 'manual' && <span className="chip ml-2 bg-ink text-white">Manual</span>}{needsAttention(o) && <span className="chip ml-2 bg-brand-500 text-white">Needs attention</span>} <span className="text-sm text-ink-500">· {dateFmt(o.created_at)} · {o.shipping_address.name}</span></span>
              <span className="flex items-center gap-3"><strong>{inr(o.total)}</strong><span className="chip bg-cement-100">{STATUS_LABEL[o.status]}</span></span>
            </button>
            {open === o.id && (
              <div className="mt-4 grid gap-4 border-t border-ink/10 pt-4 md:grid-cols-2">
                <div className="text-sm"><p className="font-semibold">Ship to</p><p className="text-ink-500">{o.shipping_address.name}<br />{o.shipping_address.line1}{o.shipping_address.line2 ? `, ${o.shipping_address.line2}` : ''}<br />{o.shipping_address.city}, {o.shipping_address.state} {o.shipping_address.pincode}<br />{o.shipping_address.phone} · {o.contact_email}</p>
                  <p className="mt-3 font-semibold">Items</p><ul className="text-ink-500">{o.order_items?.map((i) => <li key={i.id}>{i.product_name} ({i.color}/{i.size}) × {i.quantity}</li>)}</ul>
                  {o.invoice_number && <p className="mt-2"><Link to={`/invoice/${o.id}`} className="font-semibold text-brand-600">Invoice {o.invoice_number}</Link></p>}
                  <p className="mt-2 text-ink-500">Method: {o.payment_method ?? 'razorpay'} · Payment: {o.payments?.[0]?.status ?? '—'} {o.payments?.[0]?.razorpay_payment_id ?? ''}</p>
                  <a className="btn btn-ghost btn-sm mt-3" target="_blank" rel="noreferrer" href={customerWa(o)}>WhatsApp customer</a></div>
                <div className="space-y-3">
                  <div><label className="label" htmlFor="adminorders-f1">Status</label><select id="adminorders-f1" className="field" value={o.status} onChange={(e) => update(o.id, { status: e.target.value as OrderStatus })}>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select><p className="mt-1 text-xs text-ink-500">Cancelled or refunded puts the stock back automatically.</p></div>
                  <div className="grid grid-cols-2 gap-3"><div><label className="label" htmlFor="adminorders-f2">Courier</label><input id="adminorders-f2" className="field" defaultValue={o.courier ?? ''} onBlur={(e) => e.target.value !== (o.courier ?? '') && update(o.id, { courier: e.target.value || null })} /></div>
                    <div><label className="label" htmlFor="adminorders-f3">Tracking no.</label><input id="adminorders-f3" className="field" defaultValue={o.tracking_number ?? ''} onBlur={(e) => e.target.value !== (o.tracking_number ?? '') && update(o.id, { tracking_number: e.target.value || null })} /></div></div>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => email(o.id)}>Email customer this status</button>
                  {o.source !== 'manual' && o.payments?.[0]?.status === 'paid' && (
                    <div><label className="label" htmlFor={`refund-${o.id}`}>Refund through Razorpay</label>
                      <div className="flex gap-2"><input id={`refund-${o.id}`} type="number" min={1} step="0.01" className="field" placeholder={`Amount in ₹ (blank = full ₹${(((o.payments[0].amount_paise ?? 0) - (o.payments[0].refunded_paise ?? 0)) / 100).toFixed(0)})`} value={refundAmt[o.id] ?? ''} onChange={(e) => setRefundAmt((x) => ({ ...x, [o.id]: e.target.value }))} /><button type="button" className="btn btn-dark btn-sm" onClick={() => refund(o)}>Refund</button></div>
                      <p className="mt-1 text-xs text-ink-500">A full refund moves the order to Refunded and puts the stock back.</p></div>)}
                  <div><label className="label" htmlFor="adminorders-f4">Internal note</label><textarea id="adminorders-f4" className="field" rows={2} defaultValue={o.admin_note ?? ''} onBlur={(e) => e.target.value !== (o.admin_note ?? '') && update(o.id, { admin_note: e.target.value || null })} /></div>
                </div>
              </div>
            )}
          </div>
        ))}
        {rows && list.length === 0 && <p className="py-10 text-center text-ink-500">No orders.</p>}
      </div>
    </div>
  );
}
