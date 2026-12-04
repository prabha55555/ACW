import type { Handler } from './types.js';
import { adminClient, json, requireUser } from './_lib.js';
import { esc, layout, salesEmail, sendMail } from './_mail.js';

const t = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/**
 * Public endpoint for custom / bulk / contact enquiries.
 * Always saved to the database (admin dashboard). If the customer chose the email channel,
 * we also email sales@ (and an acknowledgement to the customer) through Resend.
 * The WhatsApp message itself is opened client-side with the customer's own WhatsApp.
 */
export const handler: Handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });
  try {
    const b = JSON.parse(event.body || '{}') as Record<string, any>;
    if (b.website) return json(200, { ok: true }); // honeypot: pretend success
    const type = ['custom', 'bulk', 'contact'].includes(b.type) ? b.type : null;
    const name = t(b.name, 120); const phone = t(b.phone, 20); const email = t(b.email, 160);
    if (!type || name.length < 2 || phone.length < 7) return json(400, { error: 'Please enter your name and phone number.' });
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json(400, { error: 'Enter a valid email address.' });
    const qty = b.quantity ? Math.floor(Number(b.quantity)) : null;
    if (qty !== null && (!Number.isFinite(qty) || qty < 1 || qty > 1000000)) return json(400, { error: 'Enter a valid quantity.' });
    const files: string[] = Array.isArray(b.file_paths) ? b.file_paths.filter((p: unknown) => typeof p === 'string' && /^incoming\/[0-9a-f-]{36}\.[a-z0-9]{1,5}$/i.test(p)).slice(0, 5) : [];
    const details: Record<string, string> = {};
    if (b.details && typeof b.details === 'object') for (const [k, v] of Object.entries(b.details).slice(0, 12)) details[t(k, 40)] = t(v, 200);
    const channels: string[] = Array.isArray(b.channels) ? b.channels : [];

    const db = adminClient();
    const since = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await db.from('enquiries').select('id', { count: 'exact', head: true }).eq('phone', phone).gte('created_at', since);
    if ((count ?? 0) >= 5) return json(429, { error: 'Too many enquiries from this number. Please WhatsApp us instead.' });

    const user = await requireUser(db, event.headers); // optional
    const row = { type, name, phone, email: email || null, company: t(b.company, 160) || null, quantity: qty, details, message: t(b.message, 4000) || null, file_paths: files, user_id: user?.id ?? null };
    const { data: saved, error } = await db.from('enquiries').insert(row).select('id').single();
    if (error || !saved) throw error || new Error('insert failed');

    let emailed = false;
    if (channels.includes('email')) {
      const dl = Object.entries(details).map(([k, v]) => `<tr><td style="padding:3px 12px 3px 0;color:#58616b">${esc(k)}</td><td>${esc(v)}</td></tr>`).join('');
      const summary = `<table style="font-size:14px"><tr><td style="color:#58616b;padding-right:12px">Name</td><td>${esc(name)}</td></tr><tr><td style="color:#58616b">Phone</td><td>${esc(phone)}</td></tr><tr><td style="color:#58616b">Email</td><td>${esc(email || '-')}</td></tr>${row.company ? `<tr><td style="color:#58616b">Company</td><td>${esc(row.company)}</td></tr>` : ''}${qty ? `<tr><td style="color:#58616b">Quantity</td><td>${qty}</td></tr>` : ''}${dl}</table>${row.message ? `<p style="white-space:pre-wrap;background:#f3f5f8;padding:12px;border-radius:10px">${esc(row.message)}</p>` : ''}${files.length ? `<p>${files.length} design file(s) attached. Open them in Admin &rarr; Enquiries.</p>` : ''}`;
      emailed = await sendMail({ to: salesEmail(), subject: `New ${type} enquiry from ${name}`, html: layout(`New ${type} enquiry`, summary), replyTo: email || undefined });
      if (email) await sendMail({ to: email, subject: 'We received your enquiry', html: layout('Thanks, we have your enquiry', `<p>Hi ${esc(name)}, our team will send your quotation on WhatsApp (${esc(phone)}) shortly.</p>${summary}`), replyTo: salesEmail() });
    }
    return json(200, { ok: true, id: saved.id, emailed });
  } catch (e) {
    console.error('submit-enquiry failed', e);
    return json(500, { error: 'Could not send your enquiry. Please try WhatsApp.' });
  }
};
