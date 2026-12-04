import type { Handler } from './types.js';
import { adminClient, json, requireAdmin } from './_lib.js';
import { emailOrder } from './_mail.js';
import { computeShipping, DEFAULT_SHIPPING, INDIAN_STATES, type ShippingConfig } from '../shared/shipping.js';
import { cleanTiers, priceLines, round2 } from '../shared/pricing.js';

const t = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const STATUSES = ['pending_payment', 'paid', 'processing', 'shipped', 'delivered'];
const METHODS = ['cash', 'upi', 'bank', 'cod', 'other'];

/** Admin-only: record a phone / WhatsApp / counter order. Prices default to the shop price, or are overridden per line. */
export const handler: Handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });
  try {
    const db = adminClient();
    if (!(await requireAdmin(db, event.headers))) return json(403, { error: 'Admins only.' });
    const b = JSON.parse(event.body || '{}') as Record<string, any>;
    const name = t(b.name, 120); const phone = t(b.phone, 20).replace(/[^\d+]/g, ''); const email = t(b.email, 160);
    const a = b.address || {};
    const address = { name, phone, line1: t(a.line1, 200), line2: t(a.line2, 200), city: t(a.city, 80), state: t(a.state, 60), pincode: t(a.pincode, 10) };
    if (!name || !address.line1 || !address.city) return json(400, { error: 'Enter the customer name and address.' });
    if (!/^\d{10,13}$/.test(phone.replace('+', ''))) return json(400, { error: 'Enter a valid phone number.' });
    if (!(INDIAN_STATES as readonly string[]).includes(address.state)) return json(400, { error: 'Select a valid state.' });
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json(400, { error: 'Enter a valid email.' });
    const status = STATUSES.includes(b.status) ? b.status : 'paid'; const method = METHODS.includes(b.paymentMethod) ? b.paymentMethod : 'cash';
    const items = Array.isArray(b.items) ? b.items : [];
    if (!items.length || items.length > 50) return json(400, { error: 'Add at least one item.' });
    const ids = items.map((i: any) => String(i.variantId));
    const { data: variants, error } = await db.from('product_variants')
      .select('id, size, color, price_override, products!inner(id, name, price, weight_grams, image_urls, discount_percent, bulk_tiers)').in('id', ids);
    if (error) throw error;
    const byId = new Map((variants ?? []).map((v: any) => [v.id, v]));
    const lines = items.map((i: any) => {
      const v: any = byId.get(String(i.variantId)); const q = Math.floor(Number(i.quantity));
      if (!v || !Number.isInteger(q) || q < 1 || q > 5000) throw Object.assign(new Error('Check the items and quantities.'), { status: 400 });
      const ov = i.unitPrice === '' || i.unitPrice == null ? null : Number(i.unitPrice);
      if (ov !== null && (!Number.isFinite(ov) || ov < 0)) throw Object.assign(new Error('Invalid price override.'), { status: 400 });
      return { v, q, ov };
    });
    const priced = priceLines(lines.map((l) => ({ productId: l.v.products.id, basePrice: Number(l.v.price_override ?? l.v.products.price), quantity: l.q, discount_percent: Number(l.v.products.discount_percent) || 0, bulk_tiers: cleanTiers(l.v.products.bulk_tiers) })));
    const orderItems = lines.map((l, i) => ({ variant_id: l.v.id, product_name: l.v.products.name, size: l.v.size, color: l.v.color, unit_price: l.ov ?? priced.lines[i].unit, list_price: priced.lines[i].list, quantity: l.q, image_url: l.v.products.image_urls?.[0] ?? null }));
    const subtotal = round2(orderItems.reduce((s, i) => s + i.unit_price * i.quantity, 0));
    const discount = Math.min(subtotal, Math.max(0, Number(b.discount) || 0));
    let shipping: number;
    if (b.shipping === '' || b.shipping == null) {
      const { data: setting } = await db.from('site_settings').select('value').eq('key', 'shipping').maybeSingle();
      const cfg: ShippingConfig = { ...DEFAULT_SHIPPING, ...(setting?.value as Partial<ShippingConfig> | undefined) };
      shipping = computeShipping(address.state, lines.map((l) => ({ quantity: l.q, weightGrams: l.v.products.weight_grams })), cfg);
    } else { shipping = Math.max(0, Number(b.shipping) || 0); }
    const total = round2(subtotal - discount + shipping);

    const { data: res, error: rErr } = await db.rpc('create_manual_order', { p: { status, payment_method: method, subtotal, shipping, discount_total: discount, total, address, email, phone, note: t(b.note, 500), items: orderItems } });
    if (rErr) {
      if (/out_of_stock/.test(rErr.message)) return json(409, { error: `Not enough stock (${rErr.message.split(':')[1] ?? 0} available) for one of the items.` });
      throw rErr;
    }
    if (b.sendEmail && email && status !== 'pending_payment') await emailOrder(db, (res as any).id, { subject: (n) => `Your Aureson order ${n}`, intro: 'Thank you for your order. Here is a summary.' });
    return json(200, { ok: true, id: (res as any).id, orderNumber: (res as any).order_number });
  } catch (e: any) {
    if (e?.status === 400) return json(400, { error: e.message });
    console.error('admin-create-order failed', e); return json(500, { error: 'Could not create the order.' });
  }
};
