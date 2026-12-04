import type { SupabaseClient } from '@supabase/supabase-js';
import type { Handler } from './types.js';
import { adminClient, fetchT, json, requireAdmin, rzpAuthHeader } from './_lib.js';
import { checkEnv, envPresence } from '../shared/envSpec.js';

const has = (n: string) => !!process.env[n]?.trim();

/** Which migration each table / column proves has been run. */
const PROBES: { label: string; table: string; column: string }[] = [
  { label: '001 schema (orders, payments)', table: 'payments', column: 'razorpay_order_id' },
  { label: '006 content, offers & coupons', table: 'coupons', column: 'code' },
  { label: '007 invoices & manual orders', table: 'orders', column: 'invoice_number' },
  { label: '007 stock holds', table: 'stock_reservations', column: 'id' },
  { label: '007 newsletter', table: 'subscribers', column: 'id' },
  { label: '008 3D / 360 product media', table: 'products', column: 'model_url' },
  { label: '010 refunds & hardening', table: 'payment_refunds', column: 'refund_id' },
  { label: '010 refunded amount on payments', table: 'payments', column: 'refunded_paise' },
  { label: '010 migration log', table: 'app_migrations', column: 'name' },
];
const BUCKETS = ['product-images', 'review-media', 'site-media', 'product-media', 'enquiry-uploads'];

async function database(db: SupabaseClient) {
  const checks: { label: string; ok: boolean; detail?: string }[] = [];
  for (const p of PROBES) {
    const { error } = await db.from(p.table).select(p.column).limit(1);
    checks.push({ label: p.label, ok: !error, detail: error ? 'missing: run this migration' : undefined });
  }
  const exp = await db.from('orders').select('id').eq('status', 'expired').limit(1);
  checks.push({ label: "009 'expired' order status", ok: !exp.error, detail: exp.error ? 'missing: run 009_order_status_expired.sql' : undefined });

  const { data: buckets, error: bErr } = await db.storage.listBuckets();
  const have = new Set((buckets ?? []).map((b) => b.id));
  for (const id of BUCKETS) checks.push({ label: `storage bucket ${id}`, ok: !bErr && have.has(id), detail: have.has(id) ? undefined : 'missing: run 003 / 006 / 008' });

  const job = await db.rpc('cleanup_job_status');
  const scheduled = !job.error && (job.data as { scheduled?: boolean } | null)?.scheduled === true;
  checks.push({ label: 'pg_cron job: unpaid-order cleanup every 10 min', ok: scheduled, detail: scheduled ? undefined : 'not scheduled: enable pg_cron in Supabase (Integrations > Cron) and re-run 010, or rely on the daily Vercel cron' });
  return checks;
}

/** Live pings of the third-party credentials. Costs two small API calls, so only on request. */
async function deep() {
  const out: { label: string; ok: boolean; detail?: string }[] = [];
  if (has('RAZORPAY_KEY_ID') && has('RAZORPAY_KEY_SECRET')) {
    try {
      const r = await fetchT('https://api.razorpay.com/v1/orders?count=1', { headers: { Authorization: rzpAuthHeader() } }, 8000);
      const mode = /^rzp_live_/.test(process.env.RAZORPAY_KEY_ID!) ? 'LIVE' : 'test';
      out.push({ label: `Razorpay keys (${mode} mode)`, ok: r.ok, detail: r.ok ? undefined : `Razorpay answered ${r.status}: the key id or secret is wrong` });
    } catch { out.push({ label: 'Razorpay keys', ok: false, detail: 'Could not reach Razorpay' }); }
  } else out.push({ label: 'Razorpay keys', ok: false, detail: 'Not set' });

  if (has('RESEND_API_KEY')) {
    try {
      const r = await fetchT('https://api.resend.com/domains', { headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}` } }, 8000);
      if (r.ok) {
        const list = ((await r.json().catch(() => ({}))) as { data?: { name: string; status: string }[] }).data ?? [];
        const domain = (process.env.MAIL_FROM ?? '').match(/@([a-z0-9.-]+)/i)?.[1]?.toLowerCase();
        const d = list.find((x) => x.name.toLowerCase() === domain);
        out.push({ label: 'Resend sender domain', ok: !!d && d.status === 'verified', detail: !domain ? 'MAIL_FROM is not set' : !d ? `${domain} is not added in Resend` : d.status === 'verified' ? undefined : `${domain} is ${d.status}: finish DNS verification in Resend` });
      } else if (r.status === 401 || r.status === 403) out.push({ label: 'Resend key', ok: true, detail: 'Sending-only key (cannot list domains, so the sender domain was not checked)' });
      else out.push({ label: 'Resend key', ok: false, detail: `Resend answered ${r.status}` });
    } catch { out.push({ label: 'Resend key', ok: false, detail: 'Could not reach Resend' }); }
  } else out.push({ label: 'Resend key', ok: false, detail: 'Not set: no emails will be sent' });
  return out;
}

/**
 * GET/POST /api/health
 *  - public: { ok, ready: {...} } with only yes/no per integration, nothing else
 *  - admin (Bearer token): full report. Add { "deep": true } (POST) or ?deep=1 to also test the Razorpay and Resend credentials
 */
export const handler: Handler = async (event) => {
  if (event.httpMethod !== 'GET' && event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });
  const ready = {
    supabase: has('SUPABASE_URL') && has('SUPABASE_SERVICE_ROLE_KEY'),
    razorpay: has('RAZORPAY_KEY_ID') && has('RAZORPAY_KEY_SECRET') && has('RAZORPAY_WEBHOOK_SECRET'),
    email: has('RESEND_API_KEY') && has('MAIL_FROM'),
    site: has('SITE_URL') || has('VERCEL_PROJECT_PRODUCTION_URL'),
  };
  const pub = { ok: ready.supabase && ready.razorpay, time: new Date().toISOString(), ready };

  const authHeader = event.headers['authorization'];
  if (!authHeader || !ready.supabase) return json(200, pub);
  try {
    const db = adminClient();
    if (!(await requireAdmin(db, event.headers))) return json(200, pub);   // non-admins get the public view, never an error that leaks
    let wantDeep = event.queryStringParameters?.deep === '1';
    try { if (event.body && (JSON.parse(event.body) as { deep?: boolean }).deep) wantDeep = true; } catch { /* no body */ }
    const env = process.env as Record<string, string | undefined>;
    const [dbChecks, deepChecks] = await Promise.all([database(db), wantDeep ? deep() : Promise.resolve(null)]);
    return json(200, { ...pub, ok: pub.ok && dbChecks.every((c) => c.ok), admin: { findings: checkEnv(env), variables: envPresence(env), database: dbChecks, deep: deepChecks } });
  } catch (e) {
    console.error('health failed', e);
    return json(200, pub);
  }
};
