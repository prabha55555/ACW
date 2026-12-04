import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { SiteVideo } from '../../lib/types';
import { MediaField } from './AdminKit';

export default function AdminVideos() {
  const [rows, setRows] = useState<SiteVideo[]>([]); const [d, setD] = useState({ video_url: '', poster_url: '', title: '', sort_order: '0' }); const [err, setErr] = useState('');
  const load = () => supabase.from('site_videos').select('*').order('sort_order').then(({ data }) => setRows((data ?? []) as SiteVideo[]));
  useEffect(() => { load(); }, []);
  const add = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    if (!d.video_url) { setErr('Upload a video or paste a URL.'); return; }
    const { error } = await supabase.from('site_videos').insert({ video_url: d.video_url, poster_url: d.poster_url || null, title: d.title || null, sort_order: Number(d.sort_order) || 0 });
    if (error) setErr(error.message); else { setD({ video_url: '', poster_url: '', title: '', sort_order: '0' }); load(); }
  };
  const upd = async (id: string, patch: Partial<SiteVideo>) => { await supabase.from('site_videos').update(patch).eq('id', id); load(); };
  return (
    <div><h1 className="h-display text-3xl">Advertisement videos</h1>
      <p className="text-sm text-ink-500">Shown under “Wear the Comfort” as a landscape (16:9) carousel. MP4 or WebM, up to 100 MB. Keep clips short for fast loading.</p>
      <form onSubmit={add} className="glass mt-5 grid gap-4 rounded-2xl p-5 md:grid-cols-2">
        <MediaField label="Video (16:9)" accept="video/mp4,video/webm" value={d.video_url} onChange={(v) => setD({ ...d, video_url: v })} />
        <MediaField label="Poster image (optional)" value={d.poster_url} onChange={(v) => setD({ ...d, poster_url: v })} />
        <div><label className="label" htmlFor="adminvideos-f1">Title (optional)</label><input id="adminvideos-f1" className="field" value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} /></div>
        <div><label className="label" htmlFor="adminvideos-f2">Order</label><input id="adminvideos-f2" type="number" className="field" value={d.sort_order} onChange={(e) => setD({ ...d, sort_order: e.target.value })} /></div>
        <div className="md:col-span-2"><button className="btn btn-primary">Add video</button> {err && <span role="alert" className="ml-3 text-sm text-red-600">{err}</span>}</div>
      </form>
      <div className="mt-6 space-y-3">{rows.map((v) => (
        <div key={v.id} className="glass flex flex-wrap items-center gap-4 rounded-2xl p-4">
          <video src={v.video_url} poster={v.poster_url ?? undefined} className="h-16 rounded-lg" muted preload="metadata" /><span className="min-w-[6rem] flex-1 text-sm font-semibold">{v.title || 'Untitled'}</span>
          <input type="number" aria-label="Order" className="field !w-20 !py-2" defaultValue={v.sort_order} onBlur={(e) => Number(e.target.value) !== v.sort_order && upd(v.id, { sort_order: Number(e.target.value) })} />
          <button className="btn btn-ghost btn-sm" onClick={() => upd(v.id, { is_active: !v.is_active })}>{v.is_active ? 'Hide' : 'Show'}</button>
          <button className="btn btn-dark btn-sm !px-3" aria-label="Delete video" onClick={async () => { if (confirm('Delete this video?')) { await supabase.from('site_videos').delete().eq('id', v.id); load(); } }}><Trash2 size={14} /></button>
        </div>))}{rows.length === 0 && <p className="text-sm text-ink-500">No videos yet.</p>}</div>
    </div>
  );
}
