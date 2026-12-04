import type { Handler } from './types.js';
import { adminClient, env, fetchT, json, requireUser, rzpAuthHeader } from './_lib.js';
import { buildQuote, QuoteError } from './_pricing.js';

interface InAddress { name: string; phone: string; line1: string; line2?: string; city: string; state: string; pincode: string }
const clean = (s: unknown, max: number) => (typeof s === 'string' ? s.trim().slice(0, max) : '');

export const handler: Handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });
  try {
    const db = adminClient();
    const user = await requireUser(db, event.headers);
    if (!user) return json(401, { error: 'Please sign in to place an order.' });

    const body = JSON.parse(event.body || '{}') as { items?: unknown; address?: InAddress; couponCode?: string };
    const a = body.address;
    const address = {
      name: clean(a?.name, 120), phone: clean(a?.phone, 20).replace(/[^\d+]/g, ''),
      line1: clean(a?.line1, 200), line2: clean(a?.line2, 200), city: clean(a?.city, 80),
      state: clean(a?.state, 60), pincode: clean(a?.pincode, 10),
    };
    if (!address.name || !address.line1 || !address.city) return json(400, { error: 'Please complete the address.' });
    if (!/^\d{10,13}$/.test(address.phone.replace('+', ''))) return json(400, { error: 'Enter a valid phone number.' });
    if (!/^\d{6}$/.test(address.pincode)) return json(400, { error: 'Enter a valid 6-digit pincode.' });

    // Prices, discounts, coupon and shipping are ALL computed here from the database.
    const q = await buildQuote(db, body.items, address.state, body.couponCode, user.id);
    if (q.amountPaise < 100) return json(400, { error: 'Order total too small.' });

    const { data: order, error: oErr } = await db.from('orders').insert({
      user_id: user.id, subtotal: q.subtotal, shipping: q.shipping, total: q.total, discount_total: q.couponAmount, coupon_code: q.couponCode,
      shipping_address: address, contact_email: user.email ?? null, contact_phone: address.phone, source: 'online', payment_method: 'razorpay',
    }).select('id, order_number').single();
    if (oErr || !order) throw oErr || new Error('order insert failed');

    const { error: iErr } = await db.from('order_items').insert(q.orderItems.map((i) => ({ ...i, order_id: order.id })));
    if (iErr) { await db.from('orders').delete().eq('id', order.id); throw iErr; }

    // Hold the stock for 30 minutes while the customer pays, so two people cannot pay for the last piece.
    const { error: rErr } = await db.rpc('reserve_stock', {
      p_order: order.id, p_user: user.id, p_minutes: 30,
      p_items: q.orderItems.map((i: any) => ({ variant_id: i.variant_id, quantity: i.quantity })),
    });
    if (rErr) {
      if (/out_of_stock/.test(rErr.message)) { await db.from('orders').delete().eq('id', order.id); return json(409, { error: 'Sorry, someone else just took the last pieces of an item in your cart. Please review your cart.' }); }
      if (rErr.code === 'PGRST202') console.warn('reserve_stock missing: run migration 007');
      else { await db.from('orders').delete().eq('id', order.id); throw rErr; }
    }

    let rzp: any = null; let rzpOk = false;
    try {
      const rzpRes = await fetchT('https://api.razorpay.com/v1/orders', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: rzpAuthHeader() },
        body: JSON.stringify({ amount: q.amountPaise, currency: 'INR', receipt: order.order_number, notes: { order_id: order.id } }),
      });
      rzp = await rzpRes.json().catch(() => null); rzpOk = rzpRes.ok;
    } catch (e) { console.error('Razorpay order request failed', e); }
    if (!rzpOk || !rzp?.id) {
      await db.from('orders').delete().eq('id', order.id);     // also releases the stock hold (cascade)
      console.error('Razorpay order error', rzp?.error?.description);
      return json(502, { error: 'Payment gateway error. Please try again.' });
    }
    const { error: pErr } = await db.from('payments').insert({ order_id: order.id, razorpay_order_id: rzp.id, amount_paise: q.amountPaise });
    if (pErr) throw pErr;

    return json(200, { orderId: order.id, orderNumber: order.order_number, razorpayOrderId: rzp.id, amountPaise: q.amountPaise, subtotal: q.subtotal, shipping: q.shipping, total: q.total, keyId: env('RAZORPAY_KEY_ID') });
  } catch (e) {
    if (e instanceof QuoteError) return json(e.status, { error: e.message });
    console.error('create-razorpay-order failed', e);
    return json(500, { error: 'Could not start payment. Please try again.' });
  }
};
