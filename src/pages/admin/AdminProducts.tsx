import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, Trash2, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { Category, Product, Variant } from '../../lib/types';
import { inr, slugify } from '../../lib/format';
import { uploadPublic } from '../../lib/upload';

type VarRow = Partial<Variant> & { size: string; color: string; stock: number; _key: string };
interface Draft { id?: string; name: string; slug: string; description: string; category_id: string; fabric: string; gsm: string; sleeve: string; price: string; mrp: string; weight_grams: string; min_order_qty: string; made_to_order: boolean; is_active: boolean; is_featured: boolean; image_urls: string[]; spin_images: string[]; model_url: string; variants: VarRow[];
  long_description: string; highlights: string; details: string; how_to_use: string; care_instructions: string; discount_percent: string; bulk_tiers: { min_qty: string; percent: string }[]; offers: string; new_arrival: boolean; meta_title: string; meta_description: string }

const blank = (): Draft => ({ name: '', slug: '', description: '', category_id: '', fabric: '', gsm: '', sleeve: '', price: '', mrp: '', weight_grams: '250', min_order_qty: '1', made_to_order: false, is_active: true, is_featured: false, image_urls: [], spin_images: [], model_url: '', variants: [], long_description: '', highlights: '', details: '', how_to_use: '', care_instructions: '', discount_percent: '0', bulk_tiers: [], offers: '', new_arrival: true, meta_title: '', meta_description: '' });
const lines = (t: string) => t.split('\n').map((x) => x.trim()).filter(Boolean);
const key = () => Math.random().toString(36).slice(2);

export default function AdminProducts() {
  const [rows, setRows] = useState<Product[] | null>(null);
  const [cats, setCats] = useState<Category[]>([]);
  const [d, setD] = useState<Draft | null>(null);
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [delErr, setDelErr] = useState('');

  const load = () => supabase.from('products').select('*, categories(name,slug), product_variants(*)').order('created_at', { ascending: false }).then(({ data }) => setRows((data ?? []) as Product[]));
  useEffect(() => { load(); supabase.from('categories').select('*').order('sort_order').then(({ data }) => setCats((data ?? []) as Category[])); }, []);

  const edit = (p: Product) => setD({ id: p.id, name: p.name, slug: p.slug, description: p.description ?? '', category_id: p.category_id ?? '', fabric: p.fabric ?? '', gsm: p.gsm?.toString() ?? '', sleeve: p.sleeve ?? '', price: String(p.price), mrp: p.mrp?.toString() ?? '', weight_grams: String(p.weight_grams), min_order_qty: String(p.min_order_qty), made_to_order: p.made_to_order, is_active: p.is_active, is_featured: p.is_featured, image_urls: p.image_urls, variants: (p.product_variants ?? []).map((v) => ({ ...v, _key: v.id })),
    spin_images: p.spin_images ?? [], model_url: p.model_url ?? '', long_description: p.long_description ?? '', highlights: (p.highlights ?? []).join('\n'), details: Object.entries(p.details ?? {}).map(([k, v]) => `${k}: ${v}`).join('\n'), how_to_use: p.how_to_use ?? '', care_instructions: p.care_instructions ?? '',
    discount_percent: String(p.discount_percent ?? 0), bulk_tiers: (p.bulk_tiers ?? []).map((t) => ({ min_qty: String(t.min_qty), percent: String(t.percent) })), offers: (p.offers ?? []).join('\n'), new_arrival: !!p.new_arrival, meta_title: p.meta_title ?? '', meta_description: p.meta_description ?? '' });

  const upload = async (files: FileList | null) => {
    if (!files || !d) return; setErr('');
    try { const urls: string[] = []; for (const f of Array.from(files)) urls.push(await uploadPublic('product-images', f)); setD((x) => x && { ...x, image_urls: [...x.image_urls, ...urls] }); } catch (ex) { setErr('Image upload failed: ' + (ex as Error).message); }
  };

  const uploadSpin = async (files: FileList | null) => {
    if (!files || !d) return; setErr('');
    try { const urls: string[] = []; for (const f of Array.from(files).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))) urls.push(await uploadPublic('product-media', f)); setD((x) => x && { ...x, spin_images: [...x.spin_images, ...urls] }); } catch (ex) { setErr('360 upload failed: ' + (ex as Error).message); }
  };
  const uploadModel = async (files: FileList | null) => {
    const f = files?.[0]; if (!f || !d) return; setErr('');
    if (!f.name.toLowerCase().endsWith('.glb')) { setErr('Please choose a .glb model file.'); return; }
    try { const url = await uploadPublic('product-media', new File([f], f.name, { type: 'model/gltf-binary' })); setD((x) => x && { ...x, model_url: url }); } catch (ex) { setErr('Model upload failed: ' + (ex as Error).message); }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault(); if (!d) return; setErr(''); setBusy(true);
    try {
      const slug = slugify(d.slug || d.name);
      const body = { name: d.name.trim(), slug, description: d.description.trim() || null, category_id: d.category_id || null, fabric: d.fabric.trim() || null, gsm: d.gsm ? Number(d.gsm) : null, sleeve: d.sleeve.trim() || null,
        price: Number(d.price), mrp: d.mrp ? Number(d.mrp) : null, weight_grams: Number(d.weight_grams) || 250, min_order_qty: Number(d.min_order_qty) || 1, made_to_order: d.made_to_order, is_active: d.is_active, is_featured: d.is_featured, image_urls: d.image_urls, spin_images: d.spin_images, model_url: d.model_url.trim() || null,
        long_description: d.long_description.trim() || null, how_to_use: d.how_to_use.trim() || null, care_instructions: d.care_instructions.trim() || null,
        highlights: lines(d.highlights), offers: lines(d.offers), new_arrival: d.new_arrival, meta_title: d.meta_title.trim() || null, meta_description: d.meta_description.trim() || null,
        details: Object.fromEntries(lines(d.details).map((l) => { const i = l.indexOf(':'); return i < 0 ? [l, ''] : [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }).filter(([k]) => k)),
        discount_percent: Math.min(90, Math.max(0, Number(d.discount_percent) || 0)),
        bulk_tiers: d.bulk_tiers.map((t) => ({ min_qty: Math.floor(Number(t.min_qty)), percent: Number(t.percent) })).filter((t) => t.min_qty > 1 && t.percent > 0 && t.percent <= 90) };
      let pid = d.id;
      if (pid) { const { error } = await supabase.from('products').update(body).eq('id', pid); if (error) throw error; }
      else { const { data, error } = await supabase.from('products').insert(body).select('id').single(); if (error) throw error; pid = data.id; }

      const keep = d.variants.filter((v) => v.id).map((v) => v.id!);
      const existing = rows?.find((r) => r.id === pid)?.product_variants ?? [];
      const toDelete = existing.filter((v) => !keep.includes(v.id)).map((v) => v.id);
      if (toDelete.length) { const { error } = await supabase.from('product_variants').delete().in('id', toDelete); if (error) throw error; }
      for (const v of d.variants) {
        const vb = { product_id: pid, size: v.size.trim(), color: v.color.trim(), sku: v.sku?.trim() || null, price_override: v.price_override ?? null, stock: Math.max(0, Number(v.stock) || 0) };
        if (!vb.size || !vb.color) continue;
        const { error } = v.id ? await supabase.from('product_variants').update(vb).eq('id', v.id) : await supabase.from('product_variants').insert(vb);
        if (error) throw error;
      }
      setD(null); load();
    } catch (ex) { setErr((ex as { message?: string }).message ?? 'Save failed'); } finally { setBusy(false); }
  };

  const del = async (p: Product) => {
    if (!confirm(`Delete "${p.name}"? Past orders keep their item history.`)) return;
    const { error } = await supabase.from('products').delete().eq('id', p.id);
    if (error) setDelErr('Could not delete: ' + error.message); else { setDelErr(''); load(); }
  };
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => (x ? { ...x, [k]: v } : x));
  const setVar = (i: number, patch: Partial<VarRow>) => setD((x) => x && ({ ...x, variants: x.variants.map((v, n) => (n === i ? { ...v, ...patch } : v)) }));

  return (
    <div>
      <div className="flex items-center justify-between"><h1 className="h-display text-3xl">Products</h1><button className="btn btn-primary btn-sm" onClick={() => setD(blank())}><Plus size={16} /> Add product</button></div>
      {delErr && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{delErr}</p>}
      <div className="mt-6 overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm"><thead className="text-xs uppercase tracking-wider text-ink-500"><tr><th className="p-3">Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th /></tr></thead>
        <tbody>{!rows ? <tr><td colSpan={6}><div className="skeleton h-16" /></td></tr> : rows.map((p) => (
          <tr key={p.id} className="border-t border-ink/5">
            <td className="p-3"><div className="flex items-center gap-3">{p.image_urls[0] ? <img src={p.image_urls[0]} alt="" className="h-12 w-10 rounded-lg object-cover" /> : <div className="h-12 w-10 rounded-lg bg-pearl-200" />}<span className="font-semibold">{p.name}</span></div></td>
            <td>{p.categories?.name ?? '—'}</td><td>{inr(p.price)}</td><td>{p.made_to_order ? 'Made to order' : (p.product_variants ?? []).reduce((s, v) => s + v.stock, 0)}</td>
            <td><span className={`chip ${p.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-ink/10'}`}>{p.is_active ? 'Active' : 'Hidden'}</span></td>
            <td className="space-x-2 whitespace-nowrap text-right"><button className="btn btn-ghost btn-sm" onClick={() => edit(p)}>Edit</button><button className="btn btn-dark btn-sm !px-3" onClick={() => del(p)} aria-label={`Delete ${p.name}`}><Trash2 size={14} /></button></td></tr>))}</tbody></table></div>

      <AnimatePresence>
        {d && (
          <motion.div className="fixed inset-0 z-50 overflow-y-auto bg-ink/60 p-3 backdrop-blur-sm sm:p-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.form onSubmit={save} role="dialog" aria-modal="true" aria-label="Product editor" className="glass mx-auto max-w-3xl rounded-3xl p-5 sm:p-8" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }}>
              <div className="flex items-center justify-between"><h2 className="font-display text-xl font-semibold">{d.id ? 'Edit product' : 'New product'}</h2><button type="button" onClick={() => setD(null)} aria-label="Close"><X /></button></div>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2"><label className="label" htmlFor="adminproducts-f1">Name *</label><input id="adminproducts-f1" required className="field" value={d.name} onChange={(e) => set('name', e.target.value)} /></div>
                <div><label className="label" htmlFor="adminproducts-f2">URL slug</label><input id="adminproducts-f2" className="field" placeholder={slugify(d.name)} value={d.slug} onChange={(e) => set('slug', e.target.value)} /></div>
                <div><label className="label" htmlFor="adminproducts-f3">Category</label><select id="adminproducts-f3" className="field" value={d.category_id} onChange={(e) => set('category_id', e.target.value)}><option value="">—</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
                <div className="sm:col-span-2"><label className="label" htmlFor="adminproducts-f4">Short description (cards & search)</label><textarea id="adminproducts-f4" rows={3} className="field" value={d.description} onChange={(e) => set('description', e.target.value)} /></div>
                <div className="sm:col-span-2"><label className="label" htmlFor="adminproducts-f5">Full description (product page, "About this item")</label><textarea id="adminproducts-f5" rows={5} className="field" value={d.long_description} onChange={(e) => set('long_description', e.target.value)} /></div>
                <div className="sm:col-span-2"><label className="label" htmlFor="adminproducts-f6">Highlights (one per line)</label><textarea id="adminproducts-f6" rows={3} className="field" value={d.highlights} onChange={(e) => set('highlights', e.target.value)} /></div>
                <div className="sm:col-span-2"><label className="label" htmlFor="adminproducts-f7">Product details (one per line, "Label: value")</label><textarea id="adminproducts-f7" rows={3} className="field" placeholder={'Fit: Regular\nNeck: Round'} value={d.details} onChange={(e) => set('details', e.target.value)} /></div>
                <div className="sm:col-span-2"><label className="label" htmlFor="adminproducts-f8">How to use (blank = site default)</label><textarea id="adminproducts-f8" rows={3} className="field" value={d.how_to_use} onChange={(e) => set('how_to_use', e.target.value)} /></div>
                <div className="sm:col-span-2"><label className="label" htmlFor="adminproducts-f9">Wash &amp; care, one tip per line (blank = site default)</label><textarea id="adminproducts-f9" rows={3} className="field" value={d.care_instructions} onChange={(e) => set('care_instructions', e.target.value)} /></div>
                <div><label className="label" htmlFor="adminproducts-f10">Fabric</label><input id="adminproducts-f10" className="field" value={d.fabric} onChange={(e) => set('fabric', e.target.value)} /></div>
                <div className="grid grid-cols-2 gap-3"><div><label className="label" htmlFor="adminproducts-f11">GSM</label><input id="adminproducts-f11" type="number" className="field" value={d.gsm} onChange={(e) => set('gsm', e.target.value)} /></div><div><label className="label" htmlFor="adminproducts-f12">Sleeve</label><input id="adminproducts-f12" className="field" value={d.sleeve} onChange={(e) => set('sleeve', e.target.value)} /></div></div>
                <div><label className="label" htmlFor="adminproducts-f13">Price (₹) *</label><input id="adminproducts-f13" required type="number" min={0} step="0.01" className="field" value={d.price} onChange={(e) => set('price', e.target.value)} /></div>
                <div><label className="label" htmlFor="adminproducts-f14">MRP (₹)</label><input id="adminproducts-f14" type="number" min={0} step="0.01" className="field" value={d.mrp} onChange={(e) => set('mrp', e.target.value)} /></div>
                <div><label className="label" htmlFor="adminproducts-f15">Weight per piece (g)</label><input id="adminproducts-f15" type="number" min={1} className="field" value={d.weight_grams} onChange={(e) => set('weight_grams', e.target.value)} /></div>
                <div><label className="label" htmlFor="adminproducts-f16">Minimum order qty</label><input id="adminproducts-f16" type="number" min={1} className="field" value={d.min_order_qty} onChange={(e) => set('min_order_qty', e.target.value)} /></div>
                <div className="sm:col-span-2"><label className="label" htmlFor="adminproducts-f17">Google title (blank = product name)</label><input id="adminproducts-f17" className="field" maxLength={70} value={d.meta_title} onChange={(e) => set('meta_title', e.target.value)} /><p className="mt-1 text-xs text-ink-500">{d.meta_title.length}/70 · Shows in Google results and browser tabs.</p></div>
                <div className="sm:col-span-2"><label className="label" htmlFor="adminproducts-f18">Google description (blank = short description)</label><textarea id="adminproducts-f18" rows={2} className="field" maxLength={160} value={d.meta_description} onChange={(e) => set('meta_description', e.target.value)} /><p className="mt-1 text-xs text-ink-500">{d.meta_description.length}/160</p></div>
                <div><label className="label" htmlFor="adminproducts-f19">Discount % (0-90)</label><input id="adminproducts-f19" type="number" min={0} max={90} step="0.5" className="field" value={d.discount_percent} onChange={(e) => set('discount_percent', e.target.value)} /></div>
                <div className="sm:col-span-2"><label className="label" htmlFor="adminproducts-f20">Offer lines shown on product page (one per line)</label><textarea id="adminproducts-f20" rows={2} className="field" placeholder="Free sample on 50+ pcs" value={d.offers} onChange={(e) => set('offers', e.target.value)} /></div>
                <div className="sm:col-span-2"><div className="flex items-center justify-between"><label className="label !mb-0">Bulk discount tiers (best of product % and tier % applies)</label><button type="button" className="btn btn-ghost btn-sm" onClick={() => set('bulk_tiers', [...d.bulk_tiers, { min_qty: '', percent: '' }])}><Plus size={14} /> Tier</button></div>
                  <div className="mt-2 space-y-2">{d.bulk_tiers.map((t, i) => <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-center gap-2"><input aria-label="Minimum quantity" type="number" min={2} placeholder="Min qty e.g. 30" className="field !px-3 !py-2" value={t.min_qty} onChange={(e) => set('bulk_tiers', d.bulk_tiers.map((x, n) => n === i ? { ...x, min_qty: e.target.value } : x))} /><input aria-label="Percent off" type="number" min={1} max={90} step="0.5" placeholder="% off" className="field !px-3 !py-2" value={t.percent} onChange={(e) => set('bulk_tiers', d.bulk_tiers.map((x, n) => n === i ? { ...x, percent: e.target.value } : x))} /><button type="button" aria-label="Remove tier" onClick={() => set('bulk_tiers', d.bulk_tiers.filter((_, n) => n !== i))} className="p-2 text-ink-400 hover:text-brand-600"><Trash2 size={16} /></button></div>)}</div></div>
                <div className="flex flex-wrap gap-5 text-sm sm:col-span-2">
                  <label className="flex items-center gap-2"><input type="checkbox" checked={d.new_arrival} onChange={(e) => set('new_arrival', e.target.checked)} /> Show as New arrival</label>
                  <label className="flex items-center gap-2"><input type="checkbox" checked={d.is_active} onChange={(e) => set('is_active', e.target.checked)} /> Visible in shop</label>
                  <label className="flex items-center gap-2"><input type="checkbox" checked={d.is_featured} onChange={(e) => set('is_featured', e.target.checked)} /> Featured on home</label>
                  <label className="flex items-center gap-2"><input type="checkbox" checked={d.made_to_order} onChange={(e) => set('made_to_order', e.target.checked)} /> Made to order (ignore stock)</label>
                </div>
                <div className="sm:col-span-2"><label className="label" htmlFor="adminproducts-f21">Images (JPG/PNG/WebP, ≤5 MB)</label>
                  <input id="adminproducts-f21" type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple className="field" onChange={(e) => upload(e.target.files)} />
                  <div className="mt-3 flex flex-wrap gap-3">{d.image_urls.map((u, i) => <div key={u} className="relative"><img src={u} alt="" className="h-20 w-16 rounded-xl object-cover" /><button type="button" aria-label="Remove image" onClick={() => set('image_urls', d.image_urls.filter((_, n) => n !== i))} className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-ink text-white"><X size={12} /></button></div>)}</div></div>
              </div>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div><label className="label">360° view photos (optional)</label><p className="mb-2 text-xs text-ink-500">12 to 36 photos of the same product turned a few degrees each time, same framing. Select them all; they are ordered by file name.</p>
                  <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple className="field" onChange={(e) => uploadSpin(e.target.files)} />
                  <div className="mt-2 flex items-center justify-between text-xs text-ink-500"><span>{d.spin_images.length} photo{d.spin_images.length === 1 ? '' : 's'} added{d.spin_images.length === 1 ? ' (need at least 2)' : ''}</span>{d.spin_images.length > 0 && <button type="button" className="font-semibold text-brand-600" onClick={() => set('spin_images', [])}>Clear all</button>}</div></div>
                <div><label className="label">3D model (optional, .glb)</label><p className="mb-2 text-xs text-ink-500">A real 3D file of the product, up to 25 MB. Shoppers can drag to rotate it.</p>
                  <input type="file" accept=".glb,model/gltf-binary" className="field" onChange={(e) => uploadModel(e.target.files)} />
                  {d.model_url && <div className="mt-2 flex items-center justify-between text-xs text-ink-500"><span className="truncate">Model added</span><button type="button" className="font-semibold text-brand-600" onClick={() => set('model_url', '')}>Remove</button></div>}</div>
              </div>
              <div className="mt-6"><div className="flex items-center justify-between"><h3 className="font-display font-semibold">Variants & stock</h3><button type="button" className="btn btn-ghost btn-sm" onClick={() => set('variants', [...d.variants, { _key: key(), size: '', color: '', stock: 0 }])}><Plus size={14} /> Add</button></div>
                <div className="mt-3 space-y-2">{d.variants.map((v, i) => (
                  <div key={v._key} className="grid grid-cols-[1fr_1fr_5rem_5.5rem_auto] items-center gap-2">
                    <input aria-label="Size" placeholder="Size" className="field !px-3 !py-2" value={v.size} onChange={(e) => setVar(i, { size: e.target.value })} />
                    <input aria-label="Colour" placeholder="Colour" className="field !px-3 !py-2" value={v.color} onChange={(e) => setVar(i, { color: e.target.value })} />
                    <input aria-label="Stock" type="number" min={0} placeholder="Stock" className="field !px-3 !py-2" value={v.stock} onChange={(e) => setVar(i, { stock: Number(e.target.value) })} />
                    <input aria-label="Price override" type="number" min={0} placeholder="₹ override" className="field !px-3 !py-2" value={v.price_override ?? ''} onChange={(e) => setVar(i, { price_override: e.target.value === '' ? null : Number(e.target.value) })} />
                    <button type="button" aria-label="Remove variant" onClick={() => set('variants', d.variants.filter((_, n) => n !== i))} className="p-2 text-ink-400 hover:text-brand-600"><Trash2 size={16} /></button>
                  </div>))}</div></div>
              {err && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{err}</p>}
              <div className="mt-6 flex justify-end gap-3"><button type="button" className="btn btn-ghost" onClick={() => setD(null)}>Cancel</button><button disabled={busy} className="btn btn-primary">{busy ? 'Saving…' : 'Save product'}</button></div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
