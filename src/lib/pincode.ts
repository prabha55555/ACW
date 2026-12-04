import { INDIAN_STATES } from '../../shared/shipping';
import { isTamilNaduPincode, isValidPincode } from '../../shared/delivery';

export interface PinInfo { state: string | null; city: string | null; fromLookup: boolean }
const norm = (s: string) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
export function matchState(name: string): string | null {
  const n = norm(name);
  const hit = INDIAN_STATES.find((s) => norm(s) === n);
  if (hit) return hit;
  if (n.includes('dadra') || n.includes('daman')) return 'Dadra and Nagar Haveli and Daman and Diu';
  if (n.includes('andaman')) return 'Andaman and Nicobar Islands';
  if (n.includes('jammu')) return 'Jammu and Kashmir';
  if (n.includes('pondicherry')) return 'Puducherry';
  if (n.includes('orissa')) return 'Odisha';
  return null;
}
const cache = new Map<string, PinInfo>();
/** Looks up a 6-digit pincode (India Post public data). If the lookup is unavailable, falls back to a Tamil Nadu range check. */
export async function lookupPincode(pin: string): Promise<PinInfo | null> {
  const p = pin.trim();
  if (!isValidPincode(p)) return null;
  if (cache.has(p)) return cache.get(p)!;
  let info: PinInfo | null = null;
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 5000);
    const res = await fetch(`https://api.postalpincode.in/pincode/${p}`, { signal: ctl.signal }); clearTimeout(t);
    const j = (await res.json()) as { Status: string; PostOffice?: { State: string; District: string }[] }[];
    const po = j?.[0]?.Status === 'Success' ? j[0].PostOffice?.[0] : undefined;
    if (po) info = { state: matchState(po.State), city: po.District || null, fromLookup: true };
    else if (j?.[0]?.Status === 'Error') return null;        // pincode does not exist
  } catch { /* offline or blocked: use the fallback below */ }
  if (!info) info = { state: isTamilNaduPincode(p) ? 'Tamil Nadu' : null, city: null, fromLookup: false };
  cache.set(p, info);
  return info;
}
