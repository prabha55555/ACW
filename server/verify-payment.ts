import type { Handler } from './types.js';
import { adminClient, fetchT, hmacHex, env, json, requireUser, rzpAuthHeader, safeEqualHex } from './_lib.js';
import { notifyOrderPaid } from './_mail.js';

/**
 * Called by the browser after Razorpay Checkout succeeds. The browser callback is NOT trusted:
 * we verify the signature, then confirm the payment with Razorpay's API, then update the DB.
 */
export const handler: Handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });
  try {
    const db = adminClient();
    const user = await requireUser(db, event.headers);
    if (!user) return json(401, { error: 'Not signed in.' });

    const b = JSON.parse(event.body || '{}');
    const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = b as Record<string, string>;
    if (![orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature].every((x) => typeof x === 'string' && x.length < 100))
      return json(400, { error: 'Invalid request.' });

    // The order must belong to the caller and match the Razorpay order.
    const { data: pay } = await db.from('payments')
      .select('razorpay_order_id, amount_paise, status, orders!inner(user_id)')
      .eq('order_id', orderId).eq('razorpay_order_id', razorpay_order_id).maybeSingle();
    if (!pay || (pay as any).orders.user_id !== user.id) return json(404, { error: 'Order not found.' });
    if (pay.status === 'paid') return json(200, { status: 'paid' });

    const expected = hmacHex(env('RAZORPAY_KEY_SECRET'), `${razorpay_order_id}|${razorpay_payment_id}`);
    if (!safeEqualHex(expected, razorpay_signature)) return json(400, { error: 'Payment signature mismatch.' });

    // Double-check with Razorpay directly.
    const res = await fetchT(`https://api.razorpay.com/v1/payments/${encodeURIComponent(razorpay_payment_id)}`, {
      headers: { Authorization: rzpAuthHeader() },
    });
    const p = (await res.json()) as any;
    if (!res.ok || p.order_id !== razorpay_order_id || Number(p.amount) !== Number(pay.amount_paise))
      return json(400, { error: 'Payment could not be verified.' });
    if (p.status !== 'captured') return json(202, { status: 'pending' }); // webhook will finalise when captured

    const { data, error } = await db.rpc('mark_payment_paid', {
      p_rzp_order_id: razorpay_order_id, p_rzp_payment_id: razorpay_payment_id, p_amount_paise: pay.amount_paise,
    });
    if (error) throw error;
    if (data === 'paid') await notifyOrderPaid(db, razorpay_order_id); // emails only on the first confirmation
    return json(200, { status: 'paid' });
  } catch (e) {
    console.error('verify-payment failed', e);
    return json(500, { error: 'Verification failed. If money was deducted, your order will update shortly.' });
  }
};
