import type { Handler } from './types.js';
import { adminClient, json, requireUser } from './_lib.js';
import { buildQuote, QuoteError } from './_pricing.js';

/** Checkout preview: server-side price, discount, coupon and shipping for the current cart. */
export const handler: Handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });
  try {
    const db = adminClient();
    const user = await requireUser(db, event.headers);
    if (!user) return json(401, { error: 'Please sign in.' });
    const b = JSON.parse(event.body || '{}') as { items?: unknown; state?: string; couponCode?: string };
    const q = await buildQuote(db, b.items, b.state || null, b.couponCode, user.id);
    return json(200, { valid: true, subtotal: q.subtotal, listTotal: q.listTotal, couponAmount: q.couponAmount, couponCode: q.couponCode, shipping: q.shipping, total: q.total });
  } catch (e) {
    if (e instanceof QuoteError) return json(e.status, { valid: false, error: e.message });
    console.error('validate-coupon failed', e);
    return json(500, { valid: false, error: 'Could not check the coupon.' });
  }
};
