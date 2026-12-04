// What the app needs from its environment, and how to tell when a value looks wrong.
// Used by `npm run check:env` (reads your .env) and by the admin "System status" page (reads the live server).
// It never returns a secret value, only names and problems.

export type EnvGroup = 'Supabase' | 'Razorpay' | 'Email' | 'Site' | 'Optional';
export interface EnvVar {
  name: string;
  group: EnvGroup;
  /** required: the shop cannot work without it. recommended: works, but you should set it. optional: feature switch. */
  need: 'required' | 'recommended' | 'optional';
  /** Server-only secret (must never be a VITE_ variable). */
  secret?: boolean;
  /** Where it is read: the server functions, or baked into the browser build. */
  where: 'server' | 'browser';
  hint: string;
}

export const ENV_VARS: EnvVar[] = [
  { name: 'SUPABASE_URL', group: 'Supabase', need: 'required', where: 'server', hint: 'Project URL, e.g. https://abcd1234.supabase.co (Supabase > Settings > API)' },
  { name: 'SUPABASE_SERVICE_ROLE_KEY', group: 'Supabase', need: 'required', where: 'server', secret: true, hint: 'service_role / secret key. Server only: bypasses row-level security' },
  { name: 'VITE_SUPABASE_URL', group: 'Supabase', need: 'required', where: 'browser', hint: 'Same project URL as SUPABASE_URL' },
  { name: 'VITE_SUPABASE_ANON_KEY', group: 'Supabase', need: 'required', where: 'browser', hint: 'anon / publishable key (safe in the browser)' },
  { name: 'RAZORPAY_KEY_ID', group: 'Razorpay', need: 'required', where: 'server', hint: 'rzp_test_... in Test mode, rzp_live_... when live' },
  { name: 'RAZORPAY_KEY_SECRET', group: 'Razorpay', need: 'required', where: 'server', secret: true, hint: 'Key secret shown once when the key is created' },
  { name: 'RAZORPAY_WEBHOOK_SECRET', group: 'Razorpay', need: 'required', where: 'server', secret: true, hint: 'The secret you type when adding the webhook in the Razorpay dashboard' },
  { name: 'VITE_RAZORPAY_KEY_ID', group: 'Razorpay', need: 'optional', where: 'browser', hint: 'Fallback only; the server sends the key with every order. Must match RAZORPAY_KEY_ID' },
  { name: 'RESEND_API_KEY', group: 'Email', need: 'recommended', where: 'server', secret: true, hint: 'Without it no emails are sent (orders still work)' },
  { name: 'MAIL_FROM', group: 'Email', need: 'recommended', where: 'server', hint: 'Aureson Apparels <orders@auresonapparels.com>, on your verified Resend domain' },
  { name: 'MAIL_TO_SALES', group: 'Email', need: 'optional', where: 'server', hint: 'Defaults to sales@auresonapparels.com' },
  { name: 'SITE_URL', group: 'Site', need: 'recommended', where: 'server', hint: 'Live address, e.g. https://www.auresonapparels.com (emails, sitemap, robots)' },
  { name: 'VITE_SITE_URL', group: 'Site', need: 'recommended', where: 'browser', hint: 'Live address for share tags' },
  { name: 'NEWSLETTER_SECRET', group: 'Site', need: 'recommended', where: 'server', secret: true, hint: 'Long random text (24+ characters). Signs newsletter confirm and unsubscribe links' },
  { name: 'CRON_SECRET', group: 'Site', need: 'recommended', where: 'server', secret: true, hint: 'Long random text. Lets Vercel run the daily cleanup job; without it the job refuses to run' },
  { name: 'INSTAGRAM_ACCESS_TOKEN', group: 'Optional', need: 'optional', where: 'server', secret: true, hint: 'Automatic Instagram feed. Leave empty to use hand-added posts' },
  { name: 'VITE_WHATSAPP_NUMBER', group: 'Optional', need: 'optional', where: 'browser', hint: 'Defaults to 918870972097' },
  { name: 'VITE_INDIAMART_URL', group: 'Optional', need: 'optional', where: 'browser', hint: 'IndiaMART link' },
  { name: 'VITE_THEME', group: 'Optional', need: 'optional', where: 'browser', hint: 'pastel (default), bento or sport' },
];

export type Level = 'ok' | 'warn' | 'error';
export interface EnvFinding { level: Level; name: string; message: string }
type Env = Record<string, string | undefined>;

/** True when a real value is present: not empty and not an untouched placeholder copied from .env.example. */
const filled = (v: string | undefined) => !!v && v.trim() !== '' && !/(YOUR[-_]|^ANY_LONG|^re_X+$|^rzp_(test|live)_X+$)/.test(v.trim());

/** Reads the `role` claim of a Supabase JWT key without verifying it. Returns null for non-JWT keys. */
export function jwtRole(key: string): string | null {
  const parts = key.split('.');
  if (parts.length !== 3) return null;
  try {
    const json = typeof atob === 'function' ? atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')) : Buffer.from(parts[1], 'base64').toString('utf8');
    return (JSON.parse(json) as { role?: string }).role ?? null;
  } catch { return null; }
}

export function checkEnv(env: Env): EnvFinding[] {
  const out: EnvFinding[] = [];
  const push = (level: Level, name: string, message: string) => out.push({ level, name, message });

  for (const v of ENV_VARS) {
    const val = env[v.name];
    if (!filled(val)) {
      if (v.need === 'required') push('error', v.name, `Missing. ${v.hint}`);
      else if (v.need === 'recommended') push('warn', v.name, `Not set. ${v.hint}`);
      continue;
    }
  }

  const url = env.SUPABASE_URL?.trim(); const vurl = env.VITE_SUPABASE_URL?.trim();
  if (filled(url) && !/^https:\/\/[a-z0-9-]+\.supabase\.(co|in)\/?$/i.test(url!) && !/^http:\/\/(localhost|127\.0\.0\.1)/.test(url!)) push('warn', 'SUPABASE_URL', 'Does not look like https://<project-ref>.supabase.co');
  if (filled(url) && filled(vurl) && url!.replace(/\/$/, '') !== vurl!.replace(/\/$/, '')) push('error', 'VITE_SUPABASE_URL', 'Differs from SUPABASE_URL: the site and the server would use different databases');

  // Keys must be the right kind, and the server key must never reach the browser.
  const service = env.SUPABASE_SERVICE_ROLE_KEY?.trim(); const anon = env.VITE_SUPABASE_ANON_KEY?.trim();
  if (filled(service) && (service!.startsWith('sb_publishable_') || jwtRole(service!) === 'anon')) push('error', 'SUPABASE_SERVICE_ROLE_KEY', 'This is the public anon key. The server needs the service_role (secret) key');
  if (filled(anon)) {
    if (anon!.startsWith('sb_secret_') || jwtRole(anon!) === 'service_role') push('error', 'VITE_SUPABASE_ANON_KEY', 'CRITICAL: this is the service_role key. Anything VITE_ is public. Use the anon key here and rotate the exposed key');
    else if (filled(service) && anon === service) push('error', 'VITE_SUPABASE_ANON_KEY', 'CRITICAL: identical to the service key. Use the anon key and rotate the exposed key');
  }
  for (const name of Object.keys(env)) {
    if (!name.startsWith('VITE_')) continue;
    const val = env[name]?.trim();
    if (!filled(val)) continue;
    for (const s of ENV_VARS.filter((e) => e.secret)) {
      const secretVal = env[s.name]?.trim();
      if (filled(secretVal) && val === secretVal) push('error', name, `CRITICAL: holds the value of ${s.name}. Every VITE_ variable is published in the browser bundle`);
    }
  }

  const kid = env.RAZORPAY_KEY_ID?.trim(); const vkid = env.VITE_RAZORPAY_KEY_ID?.trim();
  if (filled(kid) && !/^rzp_(test|live)_[A-Za-z0-9]+$/.test(kid!)) push('error', 'RAZORPAY_KEY_ID', 'Should start with rzp_test_ or rzp_live_');
  if (filled(kid) && filled(vkid) && kid !== vkid) push('warn', 'VITE_RAZORPAY_KEY_ID', 'Differs from RAZORPAY_KEY_ID (test and live keys mixed?)');
  const ns = env.NEWSLETTER_SECRET?.trim();
  if (filled(ns) && ns!.length < 24) push('warn', 'NEWSLETTER_SECRET', 'Short. Use at least 24 random characters');
  const cs = env.CRON_SECRET?.trim();
  if (filled(cs) && cs!.length < 24) push('warn', 'CRON_SECRET', 'Short. Use at least 24 random characters');
  const from = env.MAIL_FROM?.trim();
  if (filled(from) && !/<[^>]+@[^>]+>|^[^<>\s]+@[^<>\s]+$/.test(from!)) push('warn', 'MAIL_FROM', 'Use the form: Name <address@your-domain.com>');
  const site = env.SITE_URL?.trim();
  if (filled(site) && !/^https:\/\//.test(site!) && !/^http:\/\/localhost/.test(site!)) push('warn', 'SITE_URL', 'Should start with https://');
  if (filled(kid) && /^rzp_live_/.test(kid!) && filled(site) && /localhost|\.vercel\.app/.test(site!)) push('warn', 'RAZORPAY_KEY_ID', 'Live key with a non-production SITE_URL: switch to the live domain before going live');

  if (!out.some((f) => f.level !== 'ok')) push('ok', 'environment', 'Everything required is set and looks right');
  return out;
}

/** Group → variables that are set / missing, with no values. For the admin status page. */
export function envPresence(env: Env) {
  return ENV_VARS.map((v) => ({ name: v.name, group: v.group, need: v.need, where: v.where, set: filled(env[v.name]) }));
}
