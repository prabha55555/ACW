import type { Handler } from './types.js';
import { adminClient, json, mailToken, requireAdmin } from './_lib.js';
import { esc, layout, sendBatch, sendMail, siteUrl } from './_mail.js';

const MAX_RECIPIENTS = 1000;   // keeps one send inside the function time limit; split bigger lists across days
const toHtml = (text: string) => text.split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>').replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1">$1</a>')}</p>`).join('');

/** Admin-only. { subject, body, testTo? }: with testTo it only sends one test mail; otherwise to every confirmed subscriber. */
export const handler: Handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });
  try {
    const db = adminClient();
    if (!(await requireAdmin(db, event.headers))) return json(403, { error: 'Admins only.' });
    const b = JSON.parse(event.body || '{}') as { subject?: string; body?: string; testTo?: string };
    const subject = String(b.subject || '').trim().slice(0, 150); const body = String(b.body || '').trim().slice(0, 8000);
    if (subject.length < 3 || body.length < 10) return json(400, { error: 'Write a subject and a message.' });
    const unsubUrl = (e: string) => `${siteUrl()}/api/newsletter-link?a=unsub&e=${encodeURIComponent(e)}&t=${mailToken('unsub', e)}`;
    const html = (e: string) => layout(subject, `${toHtml(body)}<p style="margin-top:22px;font-size:12px;color:#58616b">You are receiving this because you subscribed on our website. <a href="${esc(unsubUrl(e))}">Unsubscribe</a></p>`);
    if (b.testTo) {
      const to = String(b.testTo).trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) return json(400, { error: 'Enter a valid test email.' });
      const ok = await sendMail({ to, subject: `[TEST] ${subject}`, html: html(to) });
      return json(200, { ok, sent: ok ? 1 : 0, test: true });
    }
    const { data: subs, error } = await db.from('subscribers').select('email').eq('is_subscribed', true).limit(MAX_RECIPIENTS + 1);
    if (error) throw error;
    if (!subs?.length) return json(400, { error: 'There are no confirmed subscribers yet.' });
    if (subs.length > MAX_RECIPIENTS) return json(400, { error: `More than ${MAX_RECIPIENTS} subscribers: please contact support to send in parts.` });
    const sent = await sendBatch(subs.map((s) => ({ to: s.email, subject, html: html(s.email), headers: { 'List-Unsubscribe': `<${unsubUrl(s.email)}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } })));
    await db.from('newsletter_campaigns').insert({ subject, body, sent_count: sent });
    return json(200, { ok: sent > 0, sent, total: subs.length });
  } catch (e) { console.error('send-newsletter failed', e); return json(500, { error: 'Could not send the newsletter.' }); }
};
