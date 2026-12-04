import type { SupabaseClient } from '@supabase/supabase-js';
import { computeShipping, DEFAULT_SHIPPING, INDIAN_STATES, type ShippingConfig } from '../shared/shipping.js';
import { cleanTiers, couponDiscount, priceLines, round2, type Coupon } from '../shared/pricing.js';

export interface QuoteItem { variantId: string; quantity: number }
export interface Quote {
  orderItems: Record<string, unknown>[]; subtotal: number; listTotal: number; couponAmount: number; couponCode: string | null;
  shipping: number; total: number; amountPaise: number;
}
export class QuoteError extends Error { constructor(public status: number, message: string) { super(message); } }

const isUuid = (s: unknown): s is string => typeof s === 'string' && /^[0-9a-f-]{36}$/i.test(s);

/** Authoritative cart pricing from the database. Used by both create-razorpay-order and validate-coupon. */
export async function buildQuote(db: SupabaseClient, rawItems: unknown, state: string | null, couponCodeRaw?: string | null, userId?: string | null): Promise<Quote> {
  const items = Array.isArray(rawItems) ? (rawItems as QuoteItem[]) : [];
  if (items.length === 0 || items.length > 50) throw new QuoteError(400, 'Invalid cart.');
  const qtyByVariant = new Map<string, number>();
  for (const it of items) {
    const q = Number(it.quantity);
    if (!isUuid(it.variantId) || !Number.isInteger(q) || q < 1 || q > 500) throw new QuoteError(400, 'Invalid cart item.');
    qtyByVariant.set(it.variantId, (qtyByVariant.get(it.variantId) || 0) + q);
  }
  const ids = [...qtyByVariant.keys()];
  const { data: variants, error } = await db.from('product_variants')
    .select('id, size, color, stock, price_override, products!inner(id, name, price, weight_grams, made_to_order, is_active, min_order_qty, image_urls, discount_percent, bulk_tiers)')
    .in('id', ids);
  if (error) throw error;
  if (!variants || variants.length !== ids.length) throw new QuoteError(400, 'Some items are no longer available.');

  // Stock currently held by OTHER customers who are in the middle of paying (see reserve_stock in migration 007).
  const reserved = new Map<string, number>();
  const { data: held, error: heldErr } = await db.from('stock_reservations').select('variant_id, quantity, orders!inner(status, user_id)')
    .in('variant_id', ids).gt('expires_at', new Date().toISOString()).eq('orders.status', 'pending_payment');
  if (heldErr) console.warn('stock_reservations unavailable (run migration 007):', heldErr.message);
  for (const r of (held ?? []) as any[]) { if (userId && r.orders?.user_id === userId) continue; reserved.set(r.variant_id, (reserved.get(r.variant_id) || 0) + r.quantity); }

  const prodQty = new Map<string, number>();
  for (const v of variants as any[]) prodQty.set(v.products.id, (prodQty.get(v.products.id) || 0) + qtyByVariant.get(v.id)!);

  for (const v of variants as any[]) {
    const p = v.products; const q = qtyByVariant.get(v.id)!;
    if (!p.is_active) throw new QuoteError(400, `${p.name} is no longer available.`);
    const free = Math.max(0, v.stock - (reserved.get(v.id) || 0));
    if (!p.made_to_order && free < q) throw new QuoteError(409, free === 0 && v.stock > 0 ? `${p.name} (${v.size}, ${v.color}) is being checked out by other customers right now. Try again in a few minutes.` : `Only ${free} left of ${p.name} (${v.size}, ${v.color}).`);
    if ((prodQty.get(p.id) || 0) < (p.min_order_qty || 1)) throw new QuoteError(400, `Minimum order for ${p.name} is ${p.min_order_qty}.`);
  }

  const priced = priceLines((variants as any[]).map((v) => ({
    productId: v.products.id, basePrice: Number(v.price_override ?? v.products.price), quantity: qtyByVariant.get(v.id)!,
    discount_percent: Number(v.products.discount_percent) || 0, bulk_tiers: cleanTiers(v.products.bulk_tiers),
  })));
  const orderItems = (variants as any[]).map((v, i) => ({
    variant_id: v.id, product_name: v.products.name, size: v.size, color: v.color, unit_price: priced.lines[i].unit,
    list_price: priced.lines[i].list, quantity: qtyByVariant.get(v.id)!, image_url: v.products.image_urls?.[0] ?? null,
  }));

  let couponAmount = 0; let couponCode: string | null = null;
  const code = (couponCodeRaw || '').trim().toUpperCase();
  if (code) {
    const { data: c } = await db.from('coupons').select('*').eq('code', code).maybeSingle();
    const r = couponDiscount(c as Coupon | null, priced.subtotal);
    if (!r.ok) throw new QuoteError(400, r.reason || 'Invalid coupon.');
    couponAmount = r.amount; couponCode = code;
  }

  let shipping = 0;
  if (state) {
    if (!(INDIAN_STATES as readonly string[]).includes(state)) throw new QuoteError(400, 'Select a valid state.');
    const { data: setting } = await db.from('site_settings').select('value').eq('key', 'shipping').maybeSingle();
    const cfg: ShippingConfig = { ...DEFAULT_SHIPPING, ...(setting?.value as Partial<ShippingConfig> | undefined) };
    shipping = computeShipping(state, (variants as any[]).map((v) => ({ quantity: qtyByVariant.get(v.id)!, weightGrams: v.products.weight_grams })), cfg);
  }
  const total = round2(priced.subtotal - couponAmount + shipping);
  return { orderItems, subtotal: priced.subtotal, listTotal: priced.listTotal, couponAmount, couponCode, shipping, total, amountPaise: Math.round(total * 100) };
}
