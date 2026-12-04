import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { useCart } from '../lib/cart';
import { inr } from '../lib/format';
import { Empty, PageHero, Tick } from '../components/ui';
import { garmentFor, ProductArt } from '../lib/placeholder';

export default function Cart() {
  const { lines, priced, subtotal, savings, listTotal, setQty, remove } = useCart();
  return (
    <>
      <PageHero eyebrow="Cart" title="Your bag" />
      <div className="container-x pb-8">
        {lines.length === 0 ? <Empty title="Your cart is empty"><Link to="/shop" className="btn btn-primary mt-4">Start shopping</Link></Empty> : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_22rem]">
            <ul className="space-y-4">
              <AnimatePresence initial={false}>
                {priced.map((l) => (
                  <motion.li key={l.variantId} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -40, height: 0, marginBottom: 0 }} transition={{ duration: 0.35 }} className="gloss-card flex gap-4 p-4">
                    <Link to={`/product/${l.slug}`} className="relative z-10 h-28 w-24 shrink-0 overflow-hidden rounded-2xl bg-pearl-100">{l.image ? <img src={l.image} alt="" className="h-full w-full object-cover" /> : <div className="p-3"><ProductArt kind={garmentFor({ name: l.name })} color={l.color} /></div>}</Link>
                    <div className="relative z-10 flex min-w-0 flex-1 flex-col justify-between">
                      <div><Link to={`/product/${l.slug}`} className="font-display font-semibold hover:text-brand-600">{l.name}</Link><p className="text-sm text-ink-500">{l.color} · {l.size}</p></div>
                      <div className="flex flex-wrap items-center justify-between gap-y-2">
                        <div className="glass flex items-center rounded-full">
                          <button className="p-2" onClick={() => setQty(l.variantId, l.quantity - 1)} aria-label="Decrease"><Minus size={14} /></button>
                          <span className="w-8 text-center text-sm font-semibold"><Tick value={l.quantity} /></span>
                          <button className="p-2" onClick={() => setQty(l.variantId, l.quantity + 1)} aria-label="Increase"><Plus size={14} /></button>
                        </div>
                        <span className="text-right"><span className="block font-display font-bold">{inr(l.lineTotal)}</span>{l.percent > 0 && <span className="block text-xs text-ink-400"><s>{inr(l.price * l.quantity)}</s> <span className="font-semibold text-emerald-700">-{Math.round(l.percent)}%</span></span>}</span>
                      </div>
                    </div>
                    <button onClick={() => remove(l.variantId)} className="relative z-10 self-start p-2 text-ink-400 transition hover:text-brand-600" aria-label={`Remove ${l.name}`}><Trash2 size={18} /></button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
            <aside className="glass h-fit rounded-3xl p-6 lg:sticky lg:top-28">
              <h2 className="font-display text-lg font-semibold">Order summary</h2>
              {savings > 0 && <div className="mt-4 flex justify-between text-sm"><span className="text-ink-500">List price</span><s className="text-ink-400">{inr(listTotal)}</s></div>}
              {savings > 0 && <div className="mt-2 flex justify-between text-sm"><span className="text-emerald-700">You save</span><span className="font-semibold text-emerald-700">-{inr(savings)}</span></div>}
              <div className="mt-2 flex justify-between text-sm"><span className="text-ink-500">Subtotal</span><span className="font-semibold">{inr(subtotal)}</span></div>
              <p className="mt-2 text-xs text-ink-500">Shipping is calculated at checkout from your state and parcel weight. Online payment only (UPI, cards, net banking).</p>
              <Link to="/checkout" className="btn btn-primary mt-5 w-full">Proceed to checkout</Link>
              <p className="mt-4 text-center text-xs text-ink-500">Ordering 30+ pcs or custom prints? <Link to="/bulk-enquiry" className="font-semibold text-brand-600">Get a quote</Link></p>
            </aside>
          </div>
        )}
      </div>
    </>
  );
}
