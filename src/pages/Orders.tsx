import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Order } from '../lib/types';
import { Empty, PageHero, Spinner } from '../components/ui';
import { dateFmt, inr, STATUS_LABEL } from '../lib/format';

const STEPS = ['paid', 'processing', 'shipped', 'delivered'] as const;

export default function Orders() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  useEffect(() => {
    supabase.from('orders').select('*, order_items(*)').order('created_at', { ascending: false }).then(({ data }) => setOrders((data ?? []) as Order[]));
  }, []);
  if (!orders) return <Spinner />;
  return (
    <>
      <PageHero eyebrow="Account" title="Orders & tracking" />
      <div className="container-x space-y-5 pb-8">
        {orders.length === 0 && <Empty title="No orders yet"><Link to="/shop" className="btn btn-primary mt-4">Shop now</Link></Empty>}
        {orders.map((o, i) => {
          const idx = STEPS.indexOf(o.status as typeof STEPS[number]);
          return (
            <motion.article key={o.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="gloss-card p-6">
              <div className="relative z-10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div><h2 className="font-display text-lg font-semibold">{o.order_number}</h2><p className="text-xs text-ink-500">{dateFmt(o.created_at)}</p></div>
                  <span className={`chip ${o.status === 'cancelled' || o.status === 'refunded' || o.status === 'expired' ? 'bg-ink text-white' : o.status === 'pending_payment' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700'}`}>{STATUS_LABEL[o.status]}</span>
                </div>
                {idx >= 0 && (
                  <ol className="my-6 grid grid-cols-4 gap-2" aria-label="Order progress">
                    {STEPS.map((s, n) => (
                      <li key={s} className="text-center text-xs">
                        <motion.span initial={{ scale: 0.6 }} animate={{ scale: 1 }} className={`mx-auto grid h-8 w-8 place-items-center rounded-full ${n <= idx ? 'btn-primary' : 'bg-pearl-200 text-ink-400'}`}>{n <= idx ? <Check size={14} /> : n + 1}</motion.span>
                        <span className={`mt-1 block ${n <= idx ? 'font-semibold' : 'text-ink-400'}`}>{STATUS_LABEL[s]}</span>
                      </li>
                    ))}
                  </ol>
                )}
                <ul className="mt-3 divide-y divide-ink/5 text-sm">{o.order_items?.map((it) => <li key={it.id} className="flex justify-between py-2"><span>{it.product_name} <span className="text-ink-500">({it.color}/{it.size}) × {it.quantity}</span></span><span>{inr(it.unit_price * it.quantity)}</span></li>)}</ul>
                <div className="mt-3 flex flex-wrap justify-between gap-2 border-t border-ink/10 pt-3 text-sm"><span className="text-ink-500">Shipping {inr(o.shipping)}</span><strong>Total {inr(o.total)}</strong></div>
                {o.invoice_number && <p className="mt-3"><Link to={`/invoice/${o.id}`} className="btn btn-ghost btn-sm">Download invoice</Link></p>}
                {o.tracking_number && <p className="mt-3 rounded-xl bg-pearl-100 p-3 text-sm">Courier: <strong>{o.courier || '—'}</strong> · Tracking no: <strong>{o.tracking_number}</strong></p>}
              </div>
            </motion.article>
          );
        })}
      </div>
    </>
  );
}
