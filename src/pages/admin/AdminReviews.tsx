import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { Review } from '../../lib/types';
import { uploadPublic } from '../../lib/upload';

const upload = (_b: string, f: File) => uploadPublic('review-media', f);

export default function AdminReviews() {
  const [rows, setRows] = useState<Review[] | null>(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const [prods, setProds] = useState<{ id: string; name: string }[]>([]);
  const load = () => supabase.from('reviews').select('*').order('sort_order').order('created_at', { ascending: false }).then(({ data }) => setRows((data ?? []) as Review[]));
  useEffect(() => { load(); supabase.from('products').select('id,name').order('name').then(({ data }) => setProds((data ?? []) as { id: string; name: string }[])); }, []);
  const add = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setErr(''); setBusy(true);
    const form = e.currentTarget; const fd = new FormData(form);
    try {
      const photo = fd.get('photo') as File; const video = fd.get('video') as File;
      const row = { product_id: String(fd.get('product') || '') || null, title: String(fd.get('title') || '').trim() || null, customer_name: String(fd.get('name')).trim(), text: String(fd.get('text') || '').trim() || null, rating: Number(fd.get('rating')) || null,
        photo_url: photo?.size ? await upload('review-media', photo) : null, video_url: video?.size ? await upload('review-media', video) : null, is_approved: fd.get('approved') === 'on' };
      const { error } = await supabase.from('reviews').insert(row); if (error) throw error;
      form.reset(); load();
    } catch (ex) { setErr((ex as Error).message || 'Failed'); } finally { setBusy(false); }
  };
  return (
    <div><h1 className="h-display text-3xl">Reviews</h1><p className="text-sm text-ink-500">Only add reviews, photos and videos you have permission to publish.</p>
      <form onSubmit={add} className="glass mt-5 grid gap-3 rounded-2xl p-5 sm:grid-cols-2">
        <div><label className="label" htmlFor="adminreviews-f1">Customer name *</label><input id="adminreviews-f1" name="name" required className="field" /></div>
        <div><label className="label" htmlFor="adminreviews-f2">Rating</label><select id="adminreviews-f2" name="rating" className="field" defaultValue="5">{[5, 4, 3, 2, 1].map((n) => <option key={n}>{n}</option>)}</select></div>
        <div><label className="label" htmlFor="adminreviews-f3">Show on product (optional)</label><select id="adminreviews-f3" name="product" className="field"><option value="">General (home / reviews page)</option>{prods.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
        <div><label className="label" htmlFor="adminreviews-f4">Headline (optional)</label><input id="adminreviews-f4" name="title" maxLength={80} className="field" /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="adminreviews-f5">Testimonial</label><textarea id="adminreviews-f5" name="text" rows={2} className="field" /></div>
        <div><label className="label" htmlFor="adminreviews-f6">Photo / thumbnail</label><input id="adminreviews-f6" name="photo" type="file" accept="image/*" className="field" /></div>
        <div><label className="label" htmlFor="adminreviews-f7">Video (mp4/webm, ≤50 MB)</label><input id="adminreviews-f7" name="video" type="file" accept="video/mp4,video/webm" className="field" /></div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="approved" defaultChecked /> Publish now (permission confirmed)</label>
        <div className="sm:col-span-2"><button disabled={busy} className="btn btn-primary">{busy ? 'Uploading…' : 'Add review'}</button> {err && <span role="alert" className="ml-3 text-sm text-red-600">{err}</span>}</div>
      </form>
      <div className="mt-6 space-y-3">{rows?.map((r) => (
        <div key={r.id} className="glass flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
          <div className="flex items-center gap-3">{r.photo_url && <img src={r.photo_url} alt="" className="h-12 w-16 rounded-lg object-cover" />}<div><strong>{r.customer_name}</strong>{!r.is_approved && <span className="chip ml-2 bg-amber-100 text-amber-800">Pending</span>}<p className="line-clamp-1 text-sm text-ink-500">{r.text}</p></div></div>
          <div className="flex gap-2"><button className="btn btn-ghost btn-sm" onClick={async () => { await supabase.from('reviews').update({ is_approved: !r.is_approved }).eq('id', r.id); load(); }}>{r.is_approved ? 'Unpublish' : 'Publish'}</button>
            <button className="btn btn-dark btn-sm" onClick={async () => { if (confirm('Delete this review?')) { await supabase.from('reviews').delete().eq('id', r.id); load(); } }}>Delete</button></div>
        </div>))}</div>
    </div>
  );
}
