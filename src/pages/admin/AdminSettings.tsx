import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { DEFAULT_SHIPPING, type ShippingConfig } from '../../../shared/shipping';

export default function AdminSettings() {
  const [ship, setShip] = useState<ShippingConfig>(DEFAULT_SHIPPING);
  const [ann, setAnn] = useState({ text: '', enabled: true }); const [msg, setMsg] = useState('');
  useEffect(() => { supabase.from('site_settings').select('key,value').then(({ data }) => { data?.forEach((r) => { if (r.key === 'shipping') setShip({ ...DEFAULT_SHIPPING, ...r.value }); if (r.key === 'announcement') setAnn(r.value); }); }); }, []);
  const save = async (key: string, value: unknown) => {
    const { error } = await supabase.from('site_settings').upsert({ key, value });
    setMsg(error ? 'Save failed (admin permission required).' : 'Saved ✓');
  };
  const num = (k: keyof ShippingConfig) => (e: React.ChangeEvent<HTMLInputElement>) => setShip({ ...ship, [k]: Math.max(0, Number(e.target.value)) });
  return (
    <div className="max-w-2xl space-y-8"><h1 className="h-display text-3xl">Settings</h1><p role="status" className="text-sm text-brand-600">{msg}</p>
      <section className="glass space-y-3 rounded-2xl p-5"><h2 className="font-display font-semibold">Shipping rates (₹)</h2>
        <div className="grid gap-3 sm:grid-cols-3"><div><label className="label" htmlFor="adminsettings-f1">Tamil Nadu per kg</label><input id="adminsettings-f1" type="number" className="field" value={ship.tn_per_kg} onChange={num('tn_per_kg')} /></div>
          <div><label className="label" htmlFor="adminsettings-f2">India per slab</label><input id="adminsettings-f2" type="number" className="field" value={ship.india_per_slab} onChange={num('india_per_slab')} /></div>
          <div><label className="label" htmlFor="adminsettings-f3">Tees per slab</label><input id="adminsettings-f3" type="number" min={1} className="field" value={ship.india_slab_qty} onChange={num('india_slab_qty')} /></div></div>
        <button className="btn btn-primary btn-sm" onClick={() => save('shipping', ship)}>Save shipping</button></section>
      <section className="glass space-y-3 rounded-2xl p-5"><h2 className="font-display font-semibold">Announcement bar</h2>
        <input id="announcement-text" aria-label="Announcement text" className="field" value={ann.text} maxLength={160} onChange={(e) => setAnn({ ...ann, text: e.target.value })} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={ann.enabled} onChange={(e) => setAnn({ ...ann, enabled: e.target.checked })} /> Show on site</label>
        <button className="btn btn-primary btn-sm" onClick={() => save('announcement', ann)}>Save announcement</button></section>
    </div>
  );
}
