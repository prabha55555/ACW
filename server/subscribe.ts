import type { Handler } from './types.js';
import { adminClient, json, mailToken } from './_lib.js';
import { esc, layout, sendMail, siteUrl } from './_mail.js';

/** Newsletter signup with double opt-in: nobody is added to campaigns until they click the link we email them. */
export const handler: Handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });
  try {
    const b = JSON.parse(event.body || '{}') as { email?: string; website?: string; source?: string };
    if (b.website) return json(200, { ok: true });                              // honeypot
    const email = String(b.email || '').trim().toLowerCase().slice(0, 160);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json(400, { error: 'Enter a valid email address.' });
    const db = adminClient();
    const { data: ex } = await db.from('subscribers').select('id, is_subscribed, confirm_sent_at').eq('email', email).maybeSingle();
    if (ex?.is_subscribed) return json(200, { ok: true, message: 'You are already subscribed.' });
    if (ex?.confirm_sent_at && Date.now() - Date.parse(ex.confirm_sent_at) < 10 * 60_000) return json(200, { ok: true, message: 'Please check your inbox for the confirmation email.' });
    const now = new Date().toISOString();
    if (ex) await db.from('subscribers').update({ confirm_sent_at: now }).eq('id', ex.id);
    else await db.from('subscribers').insert({ email, source: String(b.source || 'footer').slice(0, 40), confirm_sent_at: now });
    const link = `${siteUrl()}/api/newsletter-link?a=confirm&e=${encodeURIComponent(email)}&t=${mailToken('confirm', email)}`;
    const sent = await sendMail({ to: email, subject: 'Confirm your Aureson subscription', html: layout('One last step', `<p>Tap the button to confirm that you want offers and news from Aureson Apparels.</p><p><a href="${esc(link)}" style="background:#e5232d;color:#fff;padding:12px 22px;border-radius:99px;text-decoration:none;font-weight:bold">Confirm subscription</a></p><p style="color:#58616b;font-size:12px">If you did not ask for this, ignore this email and nothing will happen.</p>`) });
    return json(200, { ok: true, message: sent ? 'Almost done! Check your inbox to confirm.' : 'Thanks! We could not send the confirmation email right now. Please try again later.' });
  } catch (e) { console.error('subscribe failed', e); return json(500, { error: 'Could not subscribe right now.' }); }
};
