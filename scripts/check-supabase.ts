// npm run check:supabase  — read-only check of your real Supabase project using the keys in .env.
// Tells you whether the keys work and which migrations / buckets are still missing. It never writes data and never prints keys.
import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const env: Record<string, string> = {};
for (const file of ['.env', '.env.local']) {
  if (!fs.existsSync(file)) continue;
  for (const l of fs.readFileSync(file, 'utf8').split(/\r?\n/)) { const m = l.match(/^([A-Z_]+)=(.*)$/); if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, ''); }
}
const url = env.SUPABASE_URL || process.env.SUPABASE_URL;
const pub = env.VITE_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
const sec = env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !pub || !sec || /YOUR[-_]/.test(url + pub + sec)) { console.error('SUPABASE_URL, VITE_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY must be set in .env first. Run: npm run check:env'); process.exit(1); }

let problems = 0;
const line = (ok: boolean | 'info', name: string, extra = '') => { if (ok === false) problems++; console.log(`${ok === true ? 'ok  ' : ok === false ? 'TODO' : 'info'} ${name}${extra ? '  ' + extra : ''}`); };
const NEEDS_SQL = 'run supabase/setup_all.sql in the SQL Editor';

async function main() {
  // 1. Keys and Auth settings
  const r = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: pub! } }).catch(() => null);
  if (!r) { line(false, 'Supabase reachable', 'could not connect: check SUPABASE_URL'); process.exit(1); }
  if (!r.ok) { line(false, 'Publishable key accepted by Auth', `HTTP ${r.status}: check VITE_SUPABASE_ANON_KEY`); process.exit(1); }
  const s = (await r.json()) as { external?: { email?: boolean }; disable_signup?: boolean; mailer_autoconfirm?: boolean };
  line(true, 'Project reachable and publishable key accepted');
  line(s.external?.email === true && s.disable_signup !== true, 'Email sign-up is open to customers', s.external?.email === true && s.disable_signup !== true ? '' : 'turn on Authentication > Providers > Email and allow sign-ups');
  line(s.mailer_autoconfirm !== true, 'Email confirmation is required (auto-confirm is off)', s.mailer_autoconfirm ? 'turn "Confirm email" on in Authentication > Providers > Email' : '');

  // 2. Secret key really authenticates (a table error such as "not found" still proves the key was accepted)
  const db = createClient(url!, sec!, { auth: { persistSession: false, autoRefreshToken: false } });
  const buckets = await db.storage.listBuckets();
  if (buckets.error) { line(false, 'Secret key accepted', `${buckets.error.message}: check SUPABASE_SERVICE_ROLE_KEY`); process.exit(1); }
  line(true, 'Secret key accepted (server can manage the project)');

  // 3. Which migrations have run
  const probes: [string, string, string][] = [
    ['001 tables, payments and profiles', 'payments', 'razorpay_order_id'], ['004 categories seeded', 'categories', 'slug'],
    ['006 coupons, banners, site content', 'coupons', 'code'], ['007 invoices, stock holds, newsletter', 'stock_reservations', 'id'],
    ['008 360 / 3D product media', 'products', 'model_url'], ['010 refunds and hardening', 'payment_refunds', 'refund_id'],
  ];
  for (const [label, table, col] of probes) { const q = await db.from(table).select(col).limit(1); line(!q.error, `Migration ${label}`, q.error ? NEEDS_SQL : ''); }
  const exp = await db.from('orders').select('id').eq('status', 'expired').limit(1);
  line(!exp.error, "Migration 009 'expired' order status", exp.error ? NEEDS_SQL : '');

  // 4. Storage buckets
  const have = new Set((buckets.data ?? []).map((b) => b.id));
  for (const id of ['product-images', 'review-media', 'site-media', 'product-media', 'enquiry-uploads']) line(have.has(id), `Storage bucket ${id}`, have.has(id) ? '' : NEEDS_SQL);

  // 5. Schedule and first admin
  const job = await db.rpc('cleanup_job_status');
  if (!job.error) line((job.data as { scheduled?: boolean })?.scheduled === true, 'pg_cron cleanup job (every 10 minutes)', (job.data as { scheduled?: boolean })?.scheduled ? '' : 'enable pg_cron: Supabase > Integrations > Cron, then re-run the last block of migration 010');
  const admins = await db.from('profiles').select('id').eq('role', 'admin').limit(1);
  if (!admins.error) line((admins.data?.length ?? 0) > 0, 'At least one admin account', (admins.data?.length ?? 0) > 0 ? '' : "register on the site, confirm the email, then run: update public.profiles set role = 'admin' where email = 'you@example.com';");

  console.log(problems ? `\n${problems} item(s) to do. Re-run this command after each step.` : '\nSupabase is fully set up.');
  process.exit(problems ? 1 : 0);
}
main().catch((e) => { console.error('Check failed:', (e as Error).message); process.exit(1); });
