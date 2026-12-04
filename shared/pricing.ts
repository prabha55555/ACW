// Pricing rules shared by the storefront (display) and the server functions (authoritative).
// Per product: effective discount % = max(product discount %, best matching bulk tier %).
// Bulk tiers count the total quantity of that product across all sizes/colours in the cart.
// Coupons apply to the subtotal AFTER product/bulk discounts.
export interface BulkTier { min_qty: number; percent: number }
export interface DiscountRule { discount_percent: number; bulk_tiers: BulkTier[] }
export interface Coupon { code: string; kind: 'percent' | 'flat'; value: number; min_order: number; max_uses: number | null; used_count: number; expires_at: string | null; is_active: boolean }

export const round2 = (n: number) => Math.round(n * 100) / 100;

export function cleanTiers(t: unknown): BulkTier[] {
  if (!Array.isArray(t)) return [];
  return t.map((x) => ({ min_qty: Math.floor(Number((x as BulkTier)?.min_qty)), percent: Number((x as BulkTier)?.percent) }))
    .filter((x) => Number.isFinite(x.min_qty) && x.min_qty >= 1 && Number.isFinite(x.percent) && x.percent > 0 && x.percent <= 90)
    .sort((a, b) => a.min_qty - b.min_qty);
}

export function effectivePercent(rule: DiscountRule, productQty: number): number {
  let pct = Math.max(0, Math.min(90, Number(rule.discount_percent) || 0));
  for (const t of cleanTiers(rule.bulk_tiers)) if (productQty >= t.min_qty) pct = Math.max(pct, t.percent);
  return pct;
}
export const unitPrice = (base: number, pct: number) => round2(base * (1 - pct / 100));

export interface CartPriceLine extends DiscountRule { productId: string; basePrice: number; quantity: number }
export interface PricedLine { unit: number; list: number; percent: number; lineTotal: number }

export function priceLines(lines: CartPriceLine[]): { lines: PricedLine[]; listTotal: number; subtotal: number } {
  const qtyByProduct = new Map<string, number>();
  for (const l of lines) qtyByProduct.set(l.productId, (qtyByProduct.get(l.productId) || 0) + l.quantity);
  let listTotal = 0; let subtotal = 0;
  const out = lines.map((l) => {
    const percent = effectivePercent(l, qtyByProduct.get(l.productId) || l.quantity);
    const unit = unitPrice(l.basePrice, percent);
    listTotal += l.basePrice * l.quantity; subtotal += unit * l.quantity;
    return { unit, list: l.basePrice, percent, lineTotal: round2(unit * l.quantity) };
  });
  return { lines: out, listTotal: round2(listTotal), subtotal: round2(subtotal) };
}

export function couponDiscount(c: Coupon | null | undefined, subtotal: number, now: Date = new Date()): { ok: boolean; amount: number; reason?: string } {
  if (!c) return { ok: false, amount: 0, reason: 'Invalid coupon code.' };
  if (!c.is_active) return { ok: false, amount: 0, reason: 'This coupon is not active.' };
  if (c.expires_at && new Date(c.expires_at) < now) return { ok: false, amount: 0, reason: 'This coupon has expired.' };
  if (c.max_uses !== null && c.used_count >= c.max_uses) return { ok: false, amount: 0, reason: 'This coupon has been fully used.' };
  if (subtotal < Number(c.min_order)) return { ok: false, amount: 0, reason: `Add items worth ₹${Number(c.min_order)} or more to use this coupon.` };
  const raw = c.kind === 'percent' ? (subtotal * Number(c.value)) / 100 : Number(c.value);
  return { ok: true, amount: round2(Math.min(raw, subtotal)) };
}
