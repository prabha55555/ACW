import { useEffect, useState } from 'react';
import { MapPin, Truck } from 'lucide-react';
import { lookupPincode } from '../lib/pincode';
import { fetchSetting } from '../lib/api';
import { computeShipping, DEFAULT_SHIPPING, type ShippingConfig } from '../../shared/shipping';
import { DEFAULT_ETA, isValidPincode, parseEta } from '../../shared/delivery';
import { useContent } from '../lib/content';
import { inr } from '../lib/format';

const day = (n: number) => { const d = new Date(Date.now() + n * 86400000); return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); };
const KEY = 'aureson.pin';

/** "Check delivery" box for product pages: pincode -> state, delivery window and shipping for one piece. */
export default function PincodeCheck({ weightGrams }: { weightGrams: number }) {
  const [pin, setPin] = useState(() => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } });
  const [res, setRes] = useState<{ state: string | null; city: string | null; ship: number | null; eta: { minDays: number; maxDays: number }; approx: boolean } | 'bad' | null>(null);
  const [busy, setBusy] = useState(false); const [cfg, setCfg] = useState<ShippingConfig>(DEFAULT_SHIPPING);
  const etaTn = useContent('eta_tn'); const etaIn = useContent('eta_india');
  useEffect(() => { fetchSetting<ShippingConfig>('shipping').then((v) => v && setCfg({ ...DEFAULT_SHIPPING, ...v })).catch(() => undefined); }, []);
  const check = async (p = pin) => {
    if (!isValidPincode(p)) { setRes('bad'); return; }
    setBusy(true); const info = await lookupPincode(p); setBusy(false);
    if (!info) { setRes('bad'); return; }
    try { localStorage.setItem(KEY, p); } catch { /* ignore */ }
    const tn = info.state === 'Tamil Nadu';
    setRes({ state: info.state, city: info.city, approx: !info.fromLookup, eta: tn ? parseEta(etaTn, DEFAULT_ETA.tn) : parseEta(etaIn, DEFAULT_ETA.india), ship: info.state ? computeShipping(info.state, [{ quantity: 1, weightGrams }], cfg) : null });
  };
  useEffect(() => { if (isValidPincode(pin)) check(pin); /* run once for a remembered pincode */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="glass mt-4 rounded-2xl p-4 text-sm">
      <p className="flex items-center gap-2 font-semibold"><MapPin size={16} className="text-brand-500" /> Check delivery</p>
      <form onSubmit={(e) => { e.preventDefault(); check(); }} className="mt-3 flex gap-2">
        <input className="field !py-2" inputMode="numeric" maxLength={6} placeholder="Enter 6-digit pincode" aria-label="Delivery pincode" value={pin} onChange={(e) => { setPin(e.target.value.replace(/\D/g, '')); setRes(null); }} />
        <button className="btn btn-dark btn-sm" disabled={busy}>{busy ? '…' : 'Check'}</button>
      </form>
      <p role="status" className="mt-3" style={{ minHeight: '1.25rem' }}>
        {res === 'bad' && <span className="text-red-600">Enter a valid 6-digit pincode.</span>}
        {res && res !== 'bad' && (res.state ? (
          <span className="flex gap-2 text-ink-600"><Truck size={16} className="mt-0.5 shrink-0 text-emerald-600" /><span>Delivery to <strong>{res.city ? `${res.city}, ` : ''}{res.state}</strong> in about <strong>{day(res.eta.minDays)} – {day(res.eta.maxDays)}</strong>.{res.ship !== null && <> Shipping for 1 piece: <strong>{inr(res.ship)}</strong>.</>}{res.approx && <> (Estimate. We could not verify the pincode.)</>}</span></span>
        ) : <span className="text-ink-600">We deliver all over India. Choose your state at checkout to see the exact shipping charge.</span>)}
      </p>
    </div>
  );
}
