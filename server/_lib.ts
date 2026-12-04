import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';

export const json = (statusCode: number, body: unknown) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  body: JSON.stringify(body),
});

export function env(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing environment variable: ${name}`);
  return v;
}

/** Service-role client. Server-side ONLY — bypasses RLS. */
export function adminClient(): SupabaseClient {
  return createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Resolve the calling user from the `Authorization: Bearer <access_token>` header. */
export async function requireUser(db: SupabaseClient, headers: Record<string, string | undefined>) {
  const h = headers['authorization'] || headers['Authorization'] || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!token) return null;
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) return null;
  return data.user;
}

/** fetch() that gives up after `ms` so a slow gateway cannot hang a function. Throws on timeout. */
export async function fetchT(url: string, init: RequestInit = {}, ms = 12000): Promise<Response> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try { return await fetch(url, { ...init, signal: ctl.signal }); } finally { clearTimeout(timer); }
}

export function rzpAuthHeader(): string {
  return 'Basic ' + Buffer.from(`${env('RAZORPAY_KEY_ID')}:${env('RAZORPAY_KEY_SECRET')}`).toString('base64');
}

export function hmacHex(secret: string, payload: string): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
}

export function safeEqualHex(a: string, b: string): boolean {
  const A = Buffer.from(a, 'utf8'); const B = Buffer.from(b, 'utf8');
  return A.length === B.length && crypto.timingSafeEqual(A, B);
}

/** Signed links for newsletter confirm / unsubscribe. Secret never leaves the server. */
export function mailToken(action: string, email: string): string {
  return hmacHex(process.env.NEWSLETTER_SECRET || env('SUPABASE_SERVICE_ROLE_KEY'), `${action}:${email.toLowerCase()}`);
}
export async function requireAdmin(db: SupabaseClient, headers: Record<string, string | undefined>) {
  const user = await requireUser(db, headers);
  if (!user) return null;
  const { data: me } = await db.from('profiles').select('role').eq('id', user.id).maybeSingle();
  return me?.role === 'admin' ? user : null;
}
