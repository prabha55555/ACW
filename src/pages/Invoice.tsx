import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Download } from 'lucide-react';
import { Spinner } from '../components/ui';
import { supabase } from '../lib/supabase';
import type { Order } from '../lib/types';
import { useContent } from '../lib/content';
import { useSeo } from '../lib/seo';
import { amountInWords, gstBreakup } from '../../shared/invoice';
import { inr } from '../lib/format';

const fmt = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });

/** Printable GST invoice for shop orders (customer sees their own; admins see any). "Download invoice (PDF)" opens the browser print dialog; choose Save as PDF. */
export default function Invoice() {
  const { id = '' } = useParams();
  const [o, setO] = useState<Order | null | undefined>(undefined);
  const seller = { name: useContent('seller_name'), address: useContent('seller_address'), state: useContent('seller_state'), gstin: useContent('seller_gstin').trim(), rate: Number(useContent('gst_rate')) || 0, hsn: useContent('hsn_code'), note: useContent('invoice_note'), phone: useContent('contact_phone'), email: useContent('contact_email') };
  useSeo({ title: 'Invoice', noindex: true });
  useEffect(() => { supabase.from('orders').select('*, order_items(*)').eq('id', id).maybeSingle().then(({ data }) => setO((data as Order) ?? null)); }, [id]);
  if (o === undefined) return <Spinner />;
  if (!o) return <div className="container-x py-24 text-center"><h1 className="h-display text-3xl">Invoice not found</h1><Link to="/orders" className="btn btn-primary mt-6">My orders</Link></div>;
  if (!o.invoice_number) return <div className="container-x py-24 text-center"><h1 className="h-display text-3xl">Invoice not ready</h1><p className="mt-2 text-ink-500">An invoice is issued once the order is paid.</p><Link to="/orders" className="btn btn-primary mt-6">My orders</Link></div>;
  const items = o.order_items ?? []; const a = o.shipping_address;
  const gst = seller.gstin ? gstBreakup(Number(o.total), seller.rate, a.state, seller.state) : null;
  const goods = items.reduce((s, i) => s + i.unit_price * i.quantity, 0);
  return (
    <div className="container-x py-8">
      <style>{`@media print{header,footer,.wa-float,.no-print,.announce{display:none!important}body,.invoice{background:#fff!important}.invoice{box-shadow:none!important;border:0!important;padding:0!important}main>div{transform:none!important;opacity:1!important}}`}</style>
      <div className="no-print mx-auto mb-4 flex max-w-3xl items-center justify-between"><Link to="/orders" className="text-sm font-semibold text-brand-600">← Orders</Link><span className="hidden text-xs text-ink-500 sm:inline">In the print window choose “Save as PDF”.</span><button className="btn btn-dark btn-sm" onClick={() => window.print()}><Download size={15} /> Download invoice (PDF)</button></div>
      <article className="invoice glass mx-auto max-w-3xl rounded-3xl p-6 text-sm sm:p-10">
        <header className="flex flex-wrap justify-between gap-6 border-b border-ink/10 pb-6">
          <div><h1 className="font-display text-2xl font-bold">{seller.gstin ? 'Tax Invoice' : 'Invoice'}</h1><p className="mt-1 text-ink-500">Invoice no: <strong className="text-ink">{o.invoice_number}</strong></p><p className="text-ink-500">Order: {o.order_number}</p><p className="text-ink-500">Date: {fmt(o.created_at)}</p></div>
          <div className="sm:text-right"><p className="font-display text-lg font-semibold">{seller.name}</p><p className="whitespace-pre-line text-ink-500">{seller.address}</p>{seller.gstin && <p className="text-ink-500">GSTIN: <strong className="text-ink">{seller.gstin}</strong></p>}<p className="text-ink-500">{[seller.phone, seller.email].filter(Boolean).join(' · ')}</p></div>
        </header>
        <section className="grid gap-6 border-b border-ink/10 py-6 sm:grid-cols-2">
          <div><h2 className="text-xs font-semibold uppercase tracking-wider text-ink-500">Bill to / Ship to</h2><p className="mt-2 font-semibold">{a.name}</p><p className="text-ink-600">{a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />{a.city}, {a.state} {a.pincode}<br />{a.phone}</p></div>
          <div className="sm:text-right"><h2 className="text-xs font-semibold uppercase tracking-wider text-ink-500">Payment</h2><p className="mt-2 capitalize">{o.payment_method === 'razorpay' || !o.payment_method ? 'Online (Razorpay)' : o.payment_method}</p>{gst && <p className="text-ink-500">Place of supply: {a.state}</p>}</div>
        </section>
        <div className="overflow-x-auto"><table className="mt-6 w-full min-w-[480px] text-left">
          <thead className="text-xs uppercase tracking-wider text-ink-500"><tr><th className="py-2">Item</th>{seller.gstin && <th>HSN</th>}<th className="text-right">Qty</th><th className="text-right">Price</th><th className="text-right">Amount</th></tr></thead>
          <tbody>{items.map((i) => <tr key={i.id} className="border-t border-ink/5"><td className="py-2.5">{i.product_name}<span className="block text-xs text-ink-500">{i.color} / {i.size}</span></td>{seller.gstin && <td>{seller.hsn}</td>}<td className="text-right">{i.quantity}</td><td className="text-right">{inr(i.unit_price)}</td><td className="text-right">{inr(i.unit_price * i.quantity)}</td></tr>)}</tbody>
        </table></div>
        <dl className="ml-auto mt-6 w-full max-w-xs space-y-1.5">
          <div className="flex justify-between"><dt className="text-ink-500">Items total</dt><dd>{inr(goods)}</dd></div>
          {Number(o.discount_total) > 0 && <div className="flex justify-between"><dt className="text-ink-500">Discount{o.coupon_code ? ` (${o.coupon_code})` : ''}</dt><dd>-{inr(Number(o.discount_total))}</dd></div>}
          <div className="flex justify-between"><dt className="text-ink-500">Shipping</dt><dd>{inr(o.shipping)}</dd></div>
          <div className="flex justify-between border-t border-ink/10 pt-2 font-display text-lg font-bold"><dt>Total</dt><dd>{inr(o.total)}</dd></div>
        </dl>
        {gst && (
          <div className="mt-6 rounded-2xl bg-cement-50/70 p-4 text-xs">
            <p className="font-semibold">GST included in the total ({gst.rate}%)</p>
            <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-4"><span>Taxable value: {inr(gst.taxable)}</span>{gst.intraState ? <><span>CGST {gst.rate / 2}%: {inr(gst.cgst)}</span><span>SGST {gst.rate / 2}%: {inr(gst.sgst)}</span></> : <span>IGST {gst.rate}%: {inr(gst.igst)}</span>}<span>Total tax: {inr(gst.tax)}</span></div>
          </div>
        )}
        <p className="mt-6 text-xs text-ink-500"><strong>Amount in words:</strong> {amountInWords(Number(o.total))}</p>
        <p className="mt-6 border-t border-ink/10 pt-4 text-xs text-ink-400">{seller.note}</p>
      </article>
    </div>
  );
}
