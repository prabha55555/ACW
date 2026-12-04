import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { Category } from '../../lib/types';
import { slugify } from '../../lib/format';
import { MediaField } from './AdminKit';

const blank = { name: '', slug: '', body_part: 'upper', image_url: '', sort_order: '100' };
export default function AdminCategories() {
  const [rows, setRows] = useState<Category[]>([]); const [d, setD] = useState(blank); const [err, setErr] = useState('');
  const load = () => supabase.from('categories').select('*').order('sort_order').then(({ data }) => setRows((data ?? []) as Category[]));
  useEffect(() => { load(); }, []);
  const add = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    const { error } = await supabase.from('categories').insert({ name: d.name.trim(), slug: slugify(d.slug || d.name), body_part: d.body_part, image_url: d.image_url || null, sort_order: Number(d.sort_order) || 0 });
    if (error) setErr(error.message); else { setD(blank); load(); }
  };
  const upd = async (id: string, patch: Partial<Category>) => { const { error } = await supabase.from('categories').update(patch).eq('id', id); if (error) setErr(error.message); load(); };
  return (
    <div><h1 className="h-display text-3xl">Categories</h1>
      <p className="text-sm text-ink-500">Each category belongs to Upper body (tops) or Lower body (shorts, tracks). These power the shop filters and the two home boxes.</p>
      <form onSubmit={add} className="glass mt-5 grid gap-4 rounded-2xl p-5 sm:grid-cols-2">
        <div><label className="label" htmlFor="admincategories-f1">Name *</label><input id="admincategories-f1" required className="field" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} /></div>
        <div><label className="label" htmlFor="admincategories-f2">Body part</label><select id="admincategories-f2" className="field" value={d.body_part} onChange={(e) => setD({ ...d, body_part: e.target.value })}><option value="upper">Upper body</option><option value="lower">Lower body</option></select></div>
        <div><label className="label" htmlFor="admincategories-f3">URL slug</label><input id="admincategories-f3" className="field" placeholder={slugify(d.name)} value={d.slug} onChange={(e) => setD({ ...d, slug: e.target.value })} /></div>
        <div><label className="label" htmlFor="admincategories-f4">Order</label><input id="admincategories-f4" type="number" className="field" value={d.sort_order} onChange={(e) => setD({ ...d, sort_order: e.target.value })} /></div>
        <div className="sm:col-span-2"><MediaField label="Image (optional)" value={d.image_url} onChange={(v) => setD({ ...d, image_url: v })} /></div>
        <div className="sm:col-span-2"><button className="btn btn-primary">Add category</button> {err && <span role="alert" className="ml-3 text-sm text-red-600">{err}</span>}</div>
      </form>
      <div className="mt-6 space-y-2">{rows.map((c) => (
        <div key={c.id} className="glass flex flex-wrap items-center gap-3 rounded-2xl p-3">
          <input className="field !w-48 !py-2" aria-label="Name" defaultValue={c.name} onBlur={(e) => e.target.value.trim() && e.target.value !== c.name && upd(c.id, { name: e.target.value.trim() })} />
          <select className="field !w-36 !py-2" aria-label="Body part" value={c.body_part ?? 'upper'} onChange={(e) => upd(c.id, { body_part: e.target.value as 'upper' | 'lower' })}><option value="upper">Upper</option><option value="lower">Lower</option></select>
          <input type="number" aria-label="Order" className="field !w-20 !py-2" defaultValue={c.sort_order} onBlur={(e) => Number(e.target.value) !== c.sort_order && upd(c.id, { sort_order: Number(e.target.value) })} />
          <span className="text-xs text-ink-400">/{c.slug}</span>
          <button className="btn btn-ghost btn-sm ml-auto" onClick={() => upd(c.id, { is_active: !c.is_active })}>{c.is_active ? 'Hide' : 'Show'}</button>
          <button className="btn btn-dark btn-sm !px-3" aria-label={`Delete ${c.name}`} onClick={async () => { if (confirm(`Delete "${c.name}"? Products in it become uncategorised.`)) { const { error } = await supabase.from('categories').delete().eq('id', c.id); if (error) setErr(error.message); load(); } }}><Trash2 size={14} /></button>
        </div>))}</div>
    </div>
  );
}
