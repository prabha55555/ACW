import type { Handler } from './types.js';
import { adminClient, json, requireUser } from './_lib.js';
import { esc, layout, salesEmail, sendMail } from './_mail.js';

const LABEL: Record<string, string> = { processing: 'is being prepared', shipped: 'has been shipped', delivered: 'has been delivered', cancelled: 'was cancelled', refunded: 'was refunded' };

/** Admin-only: email the customer about their order's current status. */
export const handler: Handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });
  try {
    const db = adminClient();
    const user = await requireUser(db, event.headers);
    if (!user) return json(401, { error: 'Not signed in.' });
    const { data: me } = await db.from('profiles').select('role').eq('id', user.id).maybeSingle();
    if (me?.role !== 'admin') return json(403, { error: 'Admins only.' });
    const { orderId } = JSON.parse(event.body || '{}') as { orderId?: string };
    if (!orderId) return json(400, { error: 'orderId required' });
    const { data: o } = await db.from('orders').select('order_number,status,contact_email,courier,tracking_number,shipping_address').eq('id', orderId).maybeSingle();
    if (!o) return json(404, { error: 'Order not found.' });
    if (!o.contact_email || !LABEL[o.status]) return json(200, { sent: false });
    const track = o.tracking_number ? `<p>Courier: <strong>${esc(o.courier || '-')}</strong><br>Tracking number: <strong>${esc(o.tracking_number)}</strong></p>` : '';
    const sent = await sendMail({ to: o.contact_email, subject: `Order ${o.order_number} ${LABEL[o.status]}`, html: layout(`Your order ${LABEL[o.status]}`, `<p>Hi ${esc((o.shipping_address as any)?.name || '')}, your order <strong>${esc(o.order_number)}</strong> ${LABEL[o.status]}.</p>${track}<p>Questions? Reply to this email or WhatsApp us.</p>`), replyTo: salesEmail() });
    return json(200, { sent });
  } catch (e) { console.error('notify-order-status failed', e); return json(500, { error: 'Could not send the email.' }); }
};
