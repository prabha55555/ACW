import type { Handler } from './types.js';
import { adminClient, fetchT, json, requireAdmin, rzpAuthHeader } from './_lib.js';

/**
 * Admin-only: refund a Razorpay payment from the Orders screen.
 * Body: { orderId, amount? }  amount is in rupees; leave it out for the full remaining amount.
 * The order moves to Refunded (and its stock returns) when Razorpay confirms the refund: usually straight away here,
 * otherwise through the refund.processed webhook. Both paths are idempotent per refund id.
 */
export const handler: Handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });
  try {
    const db = adminClient();
    if (!(await requireAdmin(db, event.headers))) return json(403, { error: 'Admins only.' });
    const b = JSON.parse(event.body || '{}') as { orderId?: string; amount?: number | string; reason?: string };
    if (!b.orderId || typeof b.orderId !== 'string') return json(400, { error: 'orderId required.' });

    const { data: pay } = await db.from('payments')
      .select('razorpay_payment_id, amount_paise, refunded_paise, status').eq('order_id', b.orderId).eq('status', 'paid').maybeSingle();
    if (!pay?.razorpay_payment_id) return json(404, { error: 'This order has no captured Razorpay payment to refund.' });

    const remaining = Number(pay.amount_paise) - Number(pay.refunded_paise);
    const wanted = b.amount === undefined || b.amount === '' ? remaining : Math.round(Number(b.amount) * 100);
    if (!Number.isFinite(wanted) || wanted < 100) return json(400, { error: 'Refund amount must be at least ₹1.' });
    if (wanted > remaining) return json(400, { error: `Only ₹${(remaining / 100).toFixed(2)} can still be refunded on this payment.` });

    const res = await fetchT(`https://api.razorpay.com/v1/payments/${encodeURIComponent(pay.razorpay_payment_id)}/refund`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: rzpAuthHeader() },
      body: JSON.stringify({ amount: wanted, speed: 'normal', notes: { order_id: b.orderId, reason: String(b.reason ?? '').slice(0, 200) } }),
    });
    const rf = (await res.json().catch(() => null)) as any;
    if (!res.ok || !rf?.id) {
      console.error('Razorpay refund error', rf?.error?.description);
      return json(502, { error: rf?.error?.description ? `Razorpay: ${rf.error.description}` : 'Razorpay refused the refund.' });
    }
    // Razorpay accepted it. If it is already processed, update the shop now; otherwise the webhook will.
    let state = 'pending';
    if (rf.status === 'processed') {
      const { data, error } = await db.rpc('mark_payment_refunded', { p_rzp_payment_id: pay.razorpay_payment_id, p_refund_id: rf.id, p_amount_paise: wanted });
      if (error) console.error('mark_payment_refunded failed (webhook will retry the sync)', error);
      else state = String(data);
    }
    return json(200, { ok: true, refundId: rf.id, amountPaise: wanted, razorpayStatus: rf.status, state });
  } catch (e) {
    console.error('refund-order failed', e);
    return json(500, { error: 'Could not start the refund.' });
  }
};
