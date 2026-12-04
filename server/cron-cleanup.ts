import type { SupabaseClient } from '@supabase/supabase-js';
import type { Handler } from './types.js';
import { adminClient, json, safeEqualHex } from './_lib.js';

const BUCKET = 'enquiry-uploads';
const ORPHAN_AFTER_MS = 2 * 24 * 3600_000;   // an upload never attached to an enquiry within 2 days is abandoned

/** Deletes enquiry files nobody attached to an enquiry (visitor uploaded, then left). Never deletes a referenced file. */
async function removeOrphanUploads(db: SupabaseClient) {
  // 1. every path an enquiry points at
  const referenced = new Set<string>();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from('enquiries').select('file_paths').range(from, from + 999);
    if (error) throw error;                         // if we cannot see the references, delete nothing
    for (const row of data ?? []) for (const p of (row.file_paths as string[] | null) ?? []) referenced.add(p);
    if (!data || data.length < 1000) break;
  }
  // 2. files in the public drop folder, oldest first
  const orphans: string[] = [];
  for (let offset = 0; offset < 20000; offset += 1000) {
    const { data, error } = await db.storage.from(BUCKET).list('incoming', { limit: 1000, offset, sortBy: { column: 'created_at', order: 'asc' } });
    if (error) throw error;
    for (const f of data ?? []) {
      const path = `incoming/${f.name}`;
      const age = Date.now() - new Date(f.created_at ?? Date.now()).getTime();
      if (f.id && age > ORPHAN_AFTER_MS && !referenced.has(path)) orphans.push(path);
    }
    if (!data || data.length < 1000) break;
  }
  for (let i = 0; i < orphans.length; i += 100) {
    const { error } = await db.storage.from(BUCKET).remove(orphans.slice(i, i + 100));
    if (error) throw error;
  }
  return orphans.length;
}

/**
 * Scheduled housekeeping (see "crons" in vercel.json). Vercel calls it with `Authorization: Bearer $CRON_SECRET`.
 *  - expires unpaid online orders and releases stock holds (the same job pg_cron runs every 10 minutes)
 *  - deletes abandoned enquiry uploads
 * Safe to run any number of times.
 */
export const handler: Handler = async (event) => {
  if (event.httpMethod !== 'GET' && event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });
  const secret = process.env.CRON_SECRET;
  if (!secret) return json(503, { error: 'CRON_SECRET is not set, so the cleanup job is switched off.' });
  const given = event.headers['authorization'] || '';
  if (!safeEqualHex(`Bearer ${secret}`, given)) return json(401, { error: 'Unauthorized' });

  const out: Record<string, unknown> = {};
  let failed = false;
  const db = adminClient();
  try {
    const { data, error } = await db.rpc('cleanup_stale_orders');
    if (error) throw error;
    out.orders = data;
  } catch (e) { failed = true; out.orders = 'failed'; console.error('cron: cleanup_stale_orders failed', e); }
  try { out.deletedUploads = await removeOrphanUploads(db); }
  catch (e) { failed = true; out.deletedUploads = 'failed'; console.error('cron: orphan upload cleanup failed', e); }
  return json(failed ? 500 : 200, { ok: !failed, ...out });
};
