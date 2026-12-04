import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { inr } from '../../lib/format';

interface Ord { id: string; status: string; total: number; discount_total: number | null; coupon_code: string | null; created_at: string; source: string | null; order_items: { product_name: string; quantity: number; unit_price: number }[] }
interface Low { stock: number; size: string; color: string; products: { name: string; made_to_order: boolean } | null }
const COUNTED = ['paid', 'processing', 'shipped', 'delivered'];
const ymd = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

function BarChart({ data, fmt }: { data: { label: string; value: number }[]; fmt: (n: number) => string }) {
  const max = Math.max(1, ...data.map((d) => d.value)); const W = 640; const H = 180; const bw = W / data.length;
  const [hi, setHi] = useState<number | null>(null);
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H + 22}`} className="w-full" role="img" aria-label="Revenue per day">
        {[0.25, 0.5, 0.75, 1].map((g) => <line key={g} x1="0" x2={W} y1={H - H * g} y2={H - H * g} stroke="currentColor" opacity=".08" />)}
        {data.map((d, i) => { const h = (d.value / max) * (H - 6); return (
          <g key={d.label} onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)}>
            <rect x={i * bw} y="0" width={bw} height={H} fill="transparent" />
            <rect x={i * bw + bw * 0.18} y={H - h} width={bw * 0.64} height={Math.max(h, d.value > 0 ? 2 : 0)} rx="3" fill={hi === i ? '#bf1a23' : '#e5232d'} opacity={d.value ? 1 : 0.15} />
          </g>); })}
        {data.map((d, i) => (i % Math.ceil(data.length / 8) === 0 ? <text key={d.label} x={i * bw + bw / 2} y={H + 16} textAnchor="middle" fontSize="10" fill="currentColor" opacity=".55">{d.label.slice(5)}</text> : null))}
      </svg>
      {hi !== null && <div className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 rounded-lg bg-ink px-3 py-1.5 text-xs text-white shadow-lift">{data[hi].label}: <strong>{fmt(data[hi].value)}</strong></div>}
    </div>
  );
}
const HBar = ({ rows, fmt }: { rows: { k: string; v: number }[]; fmt: (n: number) => string }) => {
  const max = Math.max(1, ...rows.map((r) => r.v));
  return <ul className="space-y-3">{rows.map((r) => <li key={r.k}><div className="flex justify-between gap-3 text-sm"><span className="truncate">{r.k}</span><span className="shrink-0 font-semibold">{fmt(r.v)}</span></div><div className="mt-1 h-2 overflow-hidden rounded-full bg-ink/10"><div className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600" style={{ width: `${(r.v / max) * 100}%` }} /></div></li>)}</ul>;
};

export default function Overview() {
  const [days, setDays] = useState(30);
  const [orders, setOrders] = useState<Ord[] | null>(null); const [low, setLow] = useState<Low[]>([]);
  const [x, setX] = useState({ enquiries: 0, subs: 0, toFulfil: 0 });
  useEffect(() => {
    (async () => {
      const since = new Date(Date.now() - days * 86400000).toISOString();
      const [o, e, s, f, l] = await Promise.all([
        supabase.from('orders').select('id,status,total,discount_total,coupon_code,created_at,source,order_items(product_name,quantity,unit_price)').gte('created_at', since).order('created_at', { ascending: false }).limit(2000),
        supabase.from('enquiries').select('id', { count: 'exact', head: true }).eq('status', 'new'),
        supabase.from('subscribers').select('id', { count: 'exact', head: true }).eq('is_subscribed', true),
        supabase.from('orders').select('id', { count: 'exact', head: true }).in('status', ['paid', 'processing']),
        supabase.from('product_variants').select('stock,size,color,products!inner(name,made_to_order,is_active)').lt('stock', 5).eq('products.made_to_order', false).eq('products.is_active', true).order('stock').limit(12),
      ]);
      setOrders((o.data ?? []) as unknown as Ord[]); setLow((l.data ?? []) as unknown as Low[]);
      setX({ enquiries: e.count ?? 0, subs: s.count ?? 0, toFulfil: f.count ?? 0 });
    })();
  }, [days]);

  const m = useMemo(() => {
    const paid = (orders ?? []).filter((o) => COUNTED.includes(o.status));
    const byDay = new Map<string, number>();
    for (let i = days - 1; i >= 0; i--) byDay.set(ymd(new Date(Date.now() - i * 86400000)), 0);
    for (const o of paid) { const k = ymd(new Date(o.created_at)); if (byDay.has(k)) byDay.set(k, (byDay.get(k) ?? 0) + Number(o.total)); }
    const prod = new Map<string, { qty: number; rev: number }>();
    for (const o of paid) for (const i of o.order_items) { const c = prod.get(i.product_name) ?? { qty: 0, rev: 0 }; c.qty += i.quantity; c.rev += i.quantity * Number(i.unit_price); prod.set(i.product_name, c); }
    const coupons = new Map<string, { n: number; off: number }>();
    for (const o of paid) if (o.coupon_code) { const c = coupons.get(o.coupon_code) ?? { n: 0, off: 0 }; c.n++; c.off += Number(o.discount_total ?? 0); coupons.set(o.coupon_code, c); }
    const status = new Map<string, number>(); for (const o of orders ?? []) status.set(o.status, (status.get(o.status) ?? 0) + 1);
    const revenue = paid.reduce((s, o) => s + Number(o.total), 0);
    return { paid, revenue, aov: paid.length ? revenue / paid.length : 0, manual: paid.filter((o) => o.source === 'manual').length, series: [...byDay].map(([label, value]) => ({ label, value })),
      topQty: [...prod].sort((a, b) => b[1].qty - a[1].qty).slice(0, 6).map(([k, v]) => ({ k, v: v.qty })), topRev: [...prod].sort((a, b) => b[1].rev - a[1].rev).slice(0, 6).map(([k, v]) => ({ k, v: v.rev })),
      coupons: [...coupons].sort((a, b) => b[1].n - a[1].n).slice(0, 6), status: [...status] };
  }, [orders, days]);

  const cards = [['Revenue', inr(m.revenue)], ['Paid orders', String(m.paid.length)], ['Avg. order', inr(Math.round(m.aov))], ['To fulfil', String(x.toFulfil)], ['New enquiries', String(x.enquiries)], ['Subscribers', String(x.subs)]];
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="h-display text-3xl">Dashboard</h1>
        <div className="glass flex rounded-full p-1" role="group" aria-label="Date range">{[7, 30, 90].map((d) => <button key={d} onClick={() => setDays(d)} aria-pressed={days === d} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${days === d ? 'btn-dark' : ''}`}>{d} days</button>)}</div></div>
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-6">{!orders ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton h-24" />) : cards.map(([k, v]) => <div key={k} className="gloss-card p-4"><div className="relative z-10"><p className="text-[11px] uppercase tracking-wider text-ink-500">{k}</p><p className="mt-1.5 font-display text-xl font-bold">{v}</p></div></div>)}</div>

      {orders && (<>
        <section className="glass mt-6 rounded-3xl p-5 sm:p-6"><div className="flex items-baseline justify-between"><h2 className="font-display font-semibold">Revenue per day</h2><span className="text-xs text-ink-500">Paid, processing, shipped and delivered orders</span></div><div className="mt-4"><BarChart data={m.series} fmt={inr} /></div>
          {m.paid.length === 0 && <p className="mt-2 text-sm text-ink-500">No paid orders in this period yet.</p>}</section>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="glass rounded-3xl p-5 sm:p-6"><h2 className="font-display font-semibold">Top products by units</h2><div className="mt-4">{m.topQty.length ? <HBar rows={m.topQty} fmt={(n) => `${n} pcs`} /> : <p className="text-sm text-ink-500">No sales yet.</p>}</div></section>
          <section className="glass rounded-3xl p-5 sm:p-6"><h2 className="font-display font-semibold">Top products by revenue</h2><div className="mt-4">{m.topRev.length ? <HBar rows={m.topRev} fmt={inr} /> : <p className="text-sm text-ink-500">No sales yet.</p>}</div></section>
          <section className="glass rounded-3xl p-5 sm:p-6"><h2 className="font-display font-semibold">Coupon usage</h2>
            {m.coupons.length ? <table className="mt-3 w-full text-sm"><thead className="text-left text-xs uppercase tracking-wider text-ink-500"><tr><th className="py-1">Code</th><th>Orders</th><th className="text-right">Discount given</th></tr></thead><tbody>{m.coupons.map(([c, v]) => <tr key={c} className="border-t border-ink/5"><td className="py-2 font-semibold">{c}</td><td>{v.n}</td><td className="text-right">{inr(v.off)}</td></tr>)}</tbody></table> : <p className="mt-3 text-sm text-ink-500">No coupons used in this period. <Link to="/admin/coupons" className="font-semibold text-brand-600">Create one</Link></p>}</section>
          <section className="glass rounded-3xl p-5 sm:p-6"><h2 className="font-display font-semibold">Order status</h2><div className="mt-3 flex flex-wrap gap-2">{m.status.length ? m.status.map(([k, v]) => <span key={k} className="chip bg-cement-100">{k.replace('_', ' ')}: <strong>{v}</strong></span>) : <p className="text-sm text-ink-500">No orders yet.</p>}</div>
            {m.manual > 0 && <p className="mt-3 text-xs text-ink-500">{m.manual} of the paid orders were entered manually.</p>}</section>
        </div>
        <section className="glass mt-6 rounded-3xl p-5 sm:p-6"><div className="flex items-baseline justify-between"><h2 className="font-display font-semibold">Low stock (under 5)</h2><Link to="/admin/products" className="text-sm font-semibold text-brand-600">Manage products</Link></div>
          {low.length ? <ul className="mt-3 grid gap-2 sm:grid-cols-2">{low.map((v, i) => <li key={i} className="flex justify-between rounded-xl bg-cement-50/70 px-3 py-2 text-sm"><span>{v.products?.name} <span className="text-ink-500">({v.color}/{v.size})</span></span><strong className={v.stock === 0 ? 'text-brand-600' : ''}>{v.stock === 0 ? 'Sold out' : `${v.stock} left`}</strong></li>)}</ul> : <p className="mt-3 text-sm text-ink-500">All variants are well stocked.</p>}</section>
      </>)}
    </div>
  );
}
