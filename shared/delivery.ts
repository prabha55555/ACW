// Pincode helper for the "Check delivery" box. Tamil Nadu pincodes run 600001-643xxx; this is an approximation
// (a few Puducherry codes share the range), so the real charge is always confirmed at checkout from the chosen state.
export const isValidPincode = (p: string) => /^[1-9]\d{5}$/.test(p.trim());
export function isTamilNaduPincode(p: string): boolean {
  if (!isValidPincode(p)) return false;
  const n = Number(p.trim()); return n >= 600000 && n <= 643999;
}
export interface Eta { minDays: number; maxDays: number }
export const DEFAULT_ETA = { tn: { minDays: 2, maxDays: 4 }, india: { minDays: 4, maxDays: 8 } };
export function parseEta(text: string, fallback: Eta): Eta {
  const m = /^\s*(\d{1,2})\s*(?:-|–|to)\s*(\d{1,2})\s*$/.exec(text);
  if (!m) return fallback; const a = Number(m[1]); const b = Number(m[2]);
  return a >= 0 && b >= a ? { minDays: a, maxDays: b } : fallback;
}
