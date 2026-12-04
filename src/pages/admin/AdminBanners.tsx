import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { Banner } from '../../lib/types';
import { MediaField } from './AdminKit';

export default function AdminBanners() {
  const [rows, setRows] = useState<Banner[]>([]); const [d, setD] = useState({ desktop_url: '', mobile_url: '', alt: '', sort_order: '0' }); const [err, setErr] = useState('');
  const load = () => supabase.from('banners').select('*').order('sort_order').then(({ data }) => setRows((data ?? []) as Banner[]));
  useEffect(() => { load(); }, []);
  const add = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    if (!d.desktop_url && !d.mobile_url) { setErr('Upload at least one image.'); return; }
    const { error } = await supabase.from('banners').insert({ desktop_url: d.desktop_url || null, mobile_url: d.mobile_url || null, alt: d.alt || null, sort_order: Number(d.sort_order) || 0 });
    if (error) setErr(error.message); else { setD({ desktop_url: '', mobile_url: '', alt: '', sort_order: '0' }); load(); }
  };
  const upd = async (id: string, patch: Partial<Banner>) => { await supabase.from('banners').update(patch).eq('id', id); load(); };
  return (
    <div><h1 className="h-display text-3xl">Banners</h1>
      <p className="text-sm text-ink-500">Image only, no text. Every banner links to the Shop page. If you upload both, phones show the 9:16 image and computers the 21:9 image.</p>
      <form onSubmit={add} className="glass mt-5 grid gap-4 rounded-2xl p-5 md:grid-cols-2">
        <MediaField label="Desktop image (21:9)" value={d.desktop_url} onChange={(v) => setD({ ...d, desktop_url: v })} hint="Recommended 2520 × 1080 px" />
        <MediaField label="Mobile image (9:16)" value={d.mobile_url} onChange={(v) => setD({ ...d, mobile_url: v })} hint="Recommended 1080 × 1920 px" />
        <div><label className="label" htmlFor="adminbanners-f1">Alt text (for accessibility)</label><input id="adminbanners-f1" className="field" value={d.alt} onChange={(e) => setD({ ...d, alt: e.target.value })} /></div>
        <div><label className="label" htmlFor="adminbanners-f2">Order (lower first)</label><input id="adminbanners-f2" type="number" className="field" value={d.sort_order} onChange={(e) => setD({ ...d, sort_order: e.target.value })} /></div>
        <div className="md:col-span-2"><button className="btn btn-primary">Add banner</button> {err && <span role="alert" className="ml-3 text-sm text-red-600">{err}</span>}</div>
      </form>
      <div className="mt-6 space-y-3">{rows.map((b) => (
        <div key={b.id} className="glass flex flex-wrap items-center gap-4 rounded-2xl p-4">
          {b.desktop_url && <img src={b.desktop_url} alt="" className="h-14 rounded-lg" />}{b.mobile_url && <img src={b.mobile_url} alt="" className="h-14 rounded-lg" />}
          <input type="number" aria-label="Order" className="field !w-20 !py-2" defaultValue={b.sort_order} onBlur={(e) => Number(e.target.value) !== b.sort_order && upd(b.id, { sort_order: Number(e.target.value) })} />
          <button className="btn btn-ghost btn-sm" onClick={() => upd(b.id, { is_active: !b.is_active })}>{b.is_active ? 'Hide' : 'Show'}</button>
          <button className="btn btn-dark btn-sm !px-3" aria-label="Delete banner" onClick={async () => { if (confirm('Delete this banner?')) { await supabase.from('banners').delete().eq('id', b.id); load(); } }}><Trash2 size={14} /></button>
        </div>))}{rows.length === 0 && <p className="text-sm text-ink-500">No banners yet.</p>}</div>
    </div>
  );
}
