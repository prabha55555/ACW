import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Spinner } from '../components/ui';
import { inr, PAID_STATUSES } from '../lib/format';
import { track } from '../lib/analytics';

export default function OrderSuccess() {
  const { id } = useParams(); const [sp] = useSearchParams();
  const [o, setO] = useState<{ order_number: string; status: string; total: number; invoice_number?: string | null } | null | undefined>(undefined);
  useEffect(() => {
    let tries = 0; let t: ReturnType<typeof setTimeout>;
    const load = async () => {
      const { data } = await supabase.from('orders').select('order_number,status,total,invoice_number').eq('id', id!).maybeSingle();
      setO(data); tries++;
      if ((data?.status === 'pending_payment' || data?.status === 'expired') && tries < 8) t = setTimeout(load, 2500); // webhook may finalise shortly
    };
    load(); return () => clearTimeout(t);
  }, [id]);
  const sent = useRef(false);
  const isPaid = !!o && (PAID_STATUSES as readonly string[]).includes(o.status);
  useEffect(() => { if (o && isPaid && !sent.current) { sent.current = true; track('purchase', { value: Number(o.total), transaction_id: o.order_number, items: [] }); } }, [o, isPaid]);
  if (o === undefined) return <Spinner />;
  const paid = isPaid;
  return (
    <div className="container-x py-16 sm:py-24">
      <div className="glass mx-auto max-w-lg rounded-[2rem] p-10 text-center">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 14 }} className="btn-primary mx-auto grid h-20 w-20 place-items-center rounded-full"><Check size={40} /></motion.div>
        <h1 className="h-display mt-6 text-3xl">{paid ? 'Order confirmed' : 'Confirming your payment…'}</h1>
        {o && <p className="mt-3 text-ink-500">Order <strong className="text-ink">{o.order_number}</strong> · {inr(o.total)}</p>}
        <p className="mt-2 text-sm text-ink-500">{paid ? 'Thank you! Updates will follow by email and WhatsApp.' : sp.get('pending') ? 'Your bank is still confirming the payment. This page updates automatically; no need to pay again.' : 'This usually takes a few seconds.'}</p>
        <div className="mt-8 flex justify-center gap-3"><Link to="/orders" className="btn btn-primary">Track order</Link>{o?.invoice_number && <Link to={`/invoice/${id}`} className="btn btn-ghost">Invoice</Link>}<Link to="/shop" className="btn btn-ghost">Keep shopping</Link></div>
      </div>
    </div>
  );
}
