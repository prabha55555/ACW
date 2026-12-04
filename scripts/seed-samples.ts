// npm run seed:samples           — adds an example catalogue (14 products with colours, sizes and stock) to YOUR Supabase project,
//                                  so the storefront looks populated while you wait for real photos.
// npm run seed:samples -- --dry  — prints what it would do, writes nothing.
// npm run seed:samples -- --remove — deletes every product whose slug starts with "sample-" (variants go with them).
// Safe to re-run: products are updated in place by slug. Uses the secret key from .env, never prints it.
import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { BULK_TIERS, SAMPLE_CARE, SAMPLE_PRODUCTS, SIZES } from './sample-products';

const env: Record<string, string> = {};
for (const file of ['.env', '.env.local']) {
  if (!fs.existsSync(file)) continue;
  for (const l of fs.readFileSync(file, 'utf8').split(/\r?\n/)) { const m = l.match(/^([A-Z_]+)=(.*)$/); if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, ''); }
}
const url = env.SUPABASE_URL || process.env.SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key || /YOUR[-_]/.test(url + key)) { console.error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env first. Run: npm run check:env'); process.exit(1); }
const dry = process.argv.includes('--dry');
const remove = process.argv.includes('--remove');
const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

const code = (s: string) => s.replace(/[^a-z0-9]/gi, '').slice(0, 3).toUpperCase();
/** Deterministic, uneven stock so the shop shows a mix of "In stock", "Only a few left" and the odd sold-out size. */
const stockFor = (pi: number, si: number, ci: number) => { const n = (pi * 7 + si * 5 + ci * 3) % 11; return n === 0 ? 0 : n < 3 ? 4 : 25 + n * 3; };

async function main() {
  if (remove) {
    const { data, error } = await sb.from('products').select('id,slug').like('slug', 'sample-%');
    if (error) throw error;
    console.log(`${data?.length ?? 0} sample products found${dry ? ' (dry run, nothing deleted)' : ''}.`);
    if (!dry && data?.length) { const { error: e2 } = await sb.from('products').delete().like('slug', 'sample-%'); if (e2) throw e2; console.log('Removed them and their sizes/colours.'); }
    return;
  }
  const { data: cats, error: ce } = await sb.from('categories').select('id,slug');
  if (ce) throw ce;
  const catId = new Map((cats ?? []).map((c) => [c.slug as string, c.id as string]));
  let made = 0, variants = 0;
  for (const [pi, p] of SAMPLE_PRODUCTS.entries()) {
    const category_id = catId.get(p.category);
    if (!category_id) { console.log(`skip  ${p.slug}: category "${p.category}" does not exist (run the migrations first)`); continue; }
    const row = {
      slug: p.slug, name: p.name, description: p.short, long_description: p.long, category_id, fabric: p.fabric, gsm: p.gsm, sleeve: p.sleeve,
      price: p.price, mrp: p.mrp, discount_percent: p.discount ?? 0, is_featured: !!p.featured, new_arrival: !!p.isNew, is_active: true,
      highlights: p.highlights, details: p.details, care_instructions: SAMPLE_CARE, bulk_tiers: BULK_TIERS, offers: p.offers ?? [], weight_grams: 250, min_order_qty: 1, made_to_order: false,
    };
    const vs = SIZES.flatMap((size, si) => p.colours.map((color, ci) => ({ size, color, stock: stockFor(pi, si, ci), sku: `SMP${String(pi + 1).padStart(2, '0')}-${size}-${code(color)}${ci}` })));
    console.log(`${dry ? 'would add' : 'add     '} ${p.name}  (${p.category}, ${vs.length} size/colour options)`);
    if (dry) continue;
    const { data: up, error } = await sb.from('products').upsert(row, { onConflict: 'slug' }).select('id').single();
    if (error) throw error;
    const { error: ve } = await sb.from('product_variants').upsert(vs.map((v) => ({ ...v, product_id: up.id })), { onConflict: 'product_id,size,color' });
    if (ve) throw ve;
    made++; variants += vs.length;
  }
  console.log(dry ? '\nDry run: nothing was written.' : `\nDone: ${made} products and ${variants} size/colour options. Remove them later with: npm run seed:samples -- --remove`);
}
main().catch((e) => { console.error('Failed:', e?.message || e); process.exit(1); });
