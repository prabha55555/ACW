import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { CouponRow } from '../../lib/types';
import { dateFmt } from '../../lib/format';

const blank = { code: '', kind: 'percent', value: '', min_order: '0', max_uses: '', expires_at: '' };
export default function AdminCoupons() {
  const [rows, setRows] = useState<CouponRow[]>([]); const [d, setD] = useState(blank); const [err, setErr] = useState('');
  const load = () => supabase.from('coupons').select('*').order('created_at', { ascending: false }).then(({ data }) => setRows((data ?? []) as CouponRow[]));
  useEffect(() => { load(); }, []);
  const add = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    const { error } = await supabase.from('coupons').insert({ code: d.code.trim().toUpperCase(), kind: d.kind, value: Number(d.value), min_order: Number(d.min_order) || 0, max_uses: d.max_uses ? Number(d.max_uses) : null, expires_at: d.expires_at ? new Date(d.expires_at + 'T23:59:59').toISOString() : null });
    if (error) setErr(error.message.includes('duplicate') ? 'That code already exists.' : error.message); else { setD(blank); load(); }
  };
  return (
    <div><h1 className="h-display text-3xl">Coupons</h1>
      <p className="text-sm text-ink-500">Customers enter a code at checkout. It applies after product discounts and is always re-checked on the server.</p>
      <form onSubmit={add} className="glass mt-5 grid gap-4 rounded-2xl p-5 sm:grid-cols-3">
        <div><label className="label" htmlFor="admincoupons-f1">Code *</label><input id="admincoupons-f1" required minLength={3} maxLength={30} className="field uppercase" value={d.code} onChange={(e) => setD({ ...d, code: e.target.value })} /></div>
        <div><label className="label" htmlFor="admincoupons-f2">Type</label><select id="admincoupons-f2" className="field" value={d.kind} onChange={(e) => setD({ ...d, kind: e.target.value })}><option value="percent">Percent off</option><option value="flat">Flat ₹ off</option></select></div>
        <div><label className="label" htmlFor="coupon-value">Value * {d.kind === 'percent' ? '(1–90 %)' : '(₹)'}</label><input id="coupon-value" required type="number" min={1} max={d.kind === 'percent' ? 90 : undefined} step="0.5" className="field" value={d.value} onChange={(e) => setD({ ...d, value: e.target.value })} /></div>
        <div><label className="label" htmlFor="admincoupons-f3">Minimum order (₹)</label><input id="admincoupons-f3" type="number" min={0} className="field" value={d.min_order} onChange={(e) => setD({ ...d, min_order: e.target.value })} /></div>
        <div><label className="label" htmlFor="admincoupons-f4">Max uses (blank = unlimited)</label><input id="admincoupons-f4" type="number" min={1} className="field" value={d.max_uses} onChange={(e) => setD({ ...d, max_uses: e.target.value })} /></div>
        <div><label className="label" htmlFor="admincoupons-f5">Expires on (optional)</label><input id="admincoupons-f5" type="date" className="field" value={d.expires_at} onChange={(e) => setD({ ...d, expires_at: e.target.value })} /></div>
        <div className="sm:col-span-3"><button className="btn btn-primary">Create coupon</button> {err && <span role="alert" className="ml-3 text-sm text-red-600">{err}</span>}</div>
      </form>
      <div className="mt-6 overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><thead className="text-xs uppercase tracking-wider text-ink-500"><tr><th className="p-3">Code</th><th>Discount</th><th>Min order</th><th>Used</th><th>Expires</th><th /></tr></thead><tbody>
        {rows.map((c) => <tr key={c.id} className="border-t border-ink/5"><td className="p-3 font-semibold">{c.code}</td><td>{c.kind === 'percent' ? `${c.value}%` : `₹${c.value}`}</td><td>₹{c.min_order}</td><td>{c.used_count}{c.max_uses ? ` / ${c.max_uses}` : ''}</td><td>{c.expires_at ? dateFmt(c.expires_at) : '—'}</td>
          <td className="space-x-2 whitespace-nowrap text-right"><button className="btn btn-ghost btn-sm" onClick={async () => { await supabase.from('coupons').update({ is_active: !c.is_active }).eq('id', c.id); load(); }}>{c.is_active ? 'Disable' : 'Enable'}</button><button className="btn btn-dark btn-sm !px-3" aria-label={`Delete ${c.code}`} onClick={async () => { if (confirm(`Delete ${c.code}?`)) { await supabase.from('coupons').delete().eq('id', c.id); load(); } }}><Trash2 size={14} /></button></td></tr>)}
      </tbody></table>{rows.length === 0 && <p className="mt-3 text-sm text-ink-500">No coupons yet.</p>}</div>
    </div>
  );
}
