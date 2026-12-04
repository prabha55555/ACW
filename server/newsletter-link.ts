import type { Handler } from './types.js';
import { adminClient, mailToken, safeEqualHex } from './_lib.js';
import { esc, layout, sendMail, siteUrl } from './_mail.js';

const back = (status: string) => ({ statusCode: 302, headers: { Location: `${siteUrl() || ''}/newsletter?status=${status}`, 'Cache-Control': 'no-store' }, body: '' });

/** GET ?a=confirm|unsub&e=<email>&t=<signed token>. Works from a mail client without signing in. */
export const handler: Handler = async (event) => {
  try {
    const q = event.queryStringParameters || {};
    const action = q.a === 'confirm' ? 'confirm' : q.a === 'unsub' ? 'unsub' : '';
    const email = String(q.e || '').trim().toLowerCase();
    if (!action || !email || !safeEqualHex(mailToken(action, email), String(q.t || ''))) return back('invalid');
    const db = adminClient();
    if (action === 'unsub') {
      await db.from('subscribers').update({ is_subscribed: false, unsubscribed_at: new Date().toISOString() }).eq('email', email);
      return back('unsubscribed');
    }
    const { data: ex } = await db.from('subscribers').select('id, is_subscribed').eq('email', email).maybeSingle();
    if (!ex) return back('invalid');
    if (!ex.is_subscribed) {
      await db.from('subscribers').update({ is_subscribed: true, unsubscribed_at: null }).eq('id', ex.id);
      const { data: c } = await db.from('site_content').select('value').eq('key', 'newsletter_coupon').maybeSingle();
      const code = String(c?.value || '').trim().toUpperCase();
      const body = code ? `<p>Welcome aboard! Use code <strong style="font-size:18px">${esc(code)}</strong> at checkout.</p>` : '<p>Welcome aboard! You will hear from us about new arrivals and offers.</p>';
      await sendMail({ to: email, subject: 'Welcome to Aureson', html: layout('You are subscribed', body) });
    }
    return back('confirmed');
  } catch (e) { console.error('newsletter-link failed', e); return back('invalid'); }
};
