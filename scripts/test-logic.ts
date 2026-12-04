// Run with: npm run test:logic   (pure logic: pricing, coupons, shop filters)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { couponDiscount, effectivePercent, priceLines, unitPrice, type Coupon } from '../shared/pricing';
import { applyFilters, EMPTY_FILTERS, facets, fromParams, isNew, toParams, type Filters } from '../src/lib/shopFilter';
import type { Product } from '../src/lib/types';
import { amountInWords, gstBreakup } from '../shared/invoice';
import { isTamilNaduPincode, isValidPincode, parseEta } from '../shared/delivery';
import { checkEnv } from '../shared/envSpec';
import { garmentFor } from '../src/lib/placeholder';
import { SAMPLE_PRODUCTS, SIZES } from './sample-products';

let n = 0; const pending: Promise<void>[] = [];
const t = (name: string, fn: () => void | Promise<void>) => {
  const r = fn();
  if (r instanceof Promise) pending.push(r.then(() => { n++; console.log('ok -', name); }));
  else { n++; console.log('ok -', name); }
};
const day = 86400000; const NOW = Date.parse('2026-10-24T00:00:00Z');

// ---- pricing ----
t('discount percent applies to unit price', () => assert.equal(unitPrice(500, 20), 400));
t('bulk tier beats a smaller product discount', () => assert.equal(effectivePercent({ discount_percent: 5, bulk_tiers: [{ min_qty: 30, percent: 12 }] }, 30), 12));
t('bulk tier not reached keeps product discount', () => assert.equal(effectivePercent({ discount_percent: 5, bulk_tiers: [{ min_qty: 30, percent: 12 }] }, 29), 5));
t('bulk tiers use quantity summed across sizes of the same product', () => {
  const r = priceLines([
    { productId: 'a', basePrice: 100, quantity: 20, discount_percent: 0, bulk_tiers: [{ min_qty: 30, percent: 10 }] },
    { productId: 'a', basePrice: 100, quantity: 10, discount_percent: 0, bulk_tiers: [{ min_qty: 30, percent: 10 }] },
    { productId: 'b', basePrice: 200, quantity: 1, discount_percent: 0, bulk_tiers: [] },
  ]);
  assert.deepEqual(r.lines.map((l) => l.unit), [90, 90, 200]); assert.equal(r.subtotal, 2900); assert.equal(r.listTotal, 3200);
});
t('discount is capped at 90%', () => assert.equal(effectivePercent({ discount_percent: 99, bulk_tiers: [] }, 1), 90));
const base: Coupon = { code: 'SAVE10', kind: 'percent', value: 10, min_order: 500, max_uses: 2, used_count: 0, expires_at: null, is_active: true };
t('percent coupon', () => assert.deepEqual(couponDiscount(base, 1000), { ok: true, amount: 100 }));
t('flat coupon never exceeds the subtotal', () => assert.equal(couponDiscount({ ...base, kind: 'flat', value: 5000, min_order: 0 }, 300).amount, 300));
t('coupon below min order rejected', () => assert.equal(couponDiscount(base, 400).ok, false));
t('coupon used up rejected', () => assert.equal(couponDiscount({ ...base, used_count: 2 }, 1000).ok, false));
t('expired coupon rejected', () => assert.equal(couponDiscount({ ...base, expires_at: '2020-01-01T00:00:00Z' }, 1000, new Date(NOW)).ok, false));
t('inactive coupon rejected', () => assert.equal(couponDiscount({ ...base, is_active: false }, 1000).ok, false));
t('unknown coupon rejected', () => assert.equal(couponDiscount(null, 1000).ok, false));

// ---- filters ----
const v = (size: string, color: string, stock: number) => ({ id: size + color, product_id: '', size, color, sku: null, price_override: null, stock });
const mk = (o: Partial<Product> & { slug: string }): Product => ({
  id: o.slug, name: o.slug, description: null, category_id: null, fabric: 'Cotton', gsm: 180, sleeve: null, price: 500, mrp: null, weight_grams: 250, min_order_qty: 1,
  made_to_order: false, image_urls: [], is_active: true, is_featured: false, categories: { name: 'Tees', slug: 'round-neck', body_part: 'upper' }, product_variants: [],
  long_description: null, highlights: [], details: {}, how_to_use: null, care_instructions: null, discount_percent: 0, bulk_tiers: [], offers: [], new_arrival: false,
  created_at: new Date(NOW - 90 * day).toISOString(), ...o,
});
const P = [
  mk({ slug: 'tee-black-m', price: 400, product_variants: [v('M', 'Black', 5), v('L', 'Red', 0)] }),
  mk({ slug: 'tank-white-s', price: 300, fabric: 'Polyester', categories: { name: 'Tank Tops', slug: 'tank-tops', body_part: 'upper' }, product_variants: [v('S', 'White', 3)], created_at: new Date(NOW - 5 * day).toISOString() }),
  mk({ slug: 'gym-short', price: 700, discount_percent: 20, categories: { name: 'Gym Shorts', slug: 'gym-shorts', body_part: 'lower' }, product_variants: [v('M', 'Black', 0), v('L', 'Navy', 2)] }),
  mk({ slug: 'track', price: 900, categories: { name: 'Track Pants', slug: 'tracks', body_part: 'lower' }, made_to_order: true, product_variants: [v('M', 'Grey', 0)], bulk_tiers: [{ min_qty: 30, percent: 10 }] }),
  mk({ slug: 'flagged-new', price: 350, new_arrival: true, product_variants: [v('M', 'Black', 1)] }),
];
const F = (o: Partial<Filters>): Filters => ({ ...EMPTY_FILTERS, ...o });
const slugs = (f: Partial<Filters>) => applyFilters(P, F(f), NOW).map((p) => p.slug).sort();

t('upper body', () => assert.deepEqual(slugs({ body: 'upper' }), ['flagged-new', 'tank-white-s', 'tee-black-m']));
t('lower body', () => assert.deepEqual(slugs({ body: 'lower' }), ['gym-short', 'track']));
t('category filter (multi)', () => assert.deepEqual(slugs({ cats: ['gym-shorts', 'tracks'] }), ['gym-short', 'track']));
t('price uses the discounted price (700 - 20% = 560)', () => { assert.deepEqual(slugs({ min: 500, max: 600 }), ['gym-short']); assert.deepEqual(slugs({ max: 350 }), ['flagged-new', 'tank-white-s']); });
t('size + colour must match the SAME variant', () => assert.deepEqual(slugs({ sizes: ['L'], colors: ['Black'] }), [])); // L exists only in Red/Navy
t('size M + Black matches (sold-out variants still match without the stock filter)', () => assert.deepEqual(slugs({ sizes: ['M'], colors: ['black'] }), ['flagged-new', 'gym-short', 'tee-black-m']));
t('size M + Black + in stock excludes the sold-out gym short', () => assert.deepEqual(slugs({ sizes: ['M'], colors: ['black'], inStock: true }), ['flagged-new', 'tee-black-m']));
t('in-stock honours the matching variant (L/Red has 0 stock)', () => assert.deepEqual(slugs({ sizes: ['L'], colors: ['Red'], inStock: true }), []));
t('in-stock keeps made-to-order items', () => assert.ok(slugs({ inStock: true }).includes('track')));
t('in-stock drops sold-out products', () => assert.ok(!slugs({ inStock: true, cats: ['gym-shorts'], sizes: ['M'] }).includes('gym-short')));
t('fabric filter is case-insensitive', () => assert.deepEqual(slugs({ fabrics: ['polyester'] }), ['tank-white-s']));
t('on offer = discount, bulk tier or offer text', () => assert.deepEqual(slugs({ onOffer: true }), ['gym-short', 'track']));
t('new arrivals = flag OR created within 30 days', () => { assert.deepEqual(slugs({ newOnly: true }), ['flagged-new', 'tank-white-s']); assert.equal(isNew(P[0], NOW), false); });
t('search words (all must match)', () => assert.deepEqual(slugs({ q: 'gym shorts' }), ['gym-short']));
t('sort low/high/discount', () => {
  assert.equal(applyFilters(P, F({ sort: 'low' }), NOW)[0].slug, 'tank-white-s');
  assert.equal(applyFilters(P, F({ sort: 'high' }), NOW)[0].slug, 'track');
  assert.equal(applyFilters(P, F({ sort: 'discount' }), NOW)[0].slug, 'gym-short');
});
t('combined: lower + on offer + in stock', () => assert.deepEqual(slugs({ body: 'lower', onOffer: true, inStock: true }), ['gym-short', 'track']));
t('facets', () => { const f = facets(P); assert.deepEqual(f.sizes, ['S', 'M', 'L']); assert.ok(f.colors.includes('Navy')); assert.equal(f.minPrice, 300); assert.equal(f.maxPrice, 900); });
t('URL round-trip', () => {
  const f = F({ cats: ['tracks'], body: 'lower', sizes: ['M', 'L'], min: 100, max: 900, inStock: true, onOffer: true, newOnly: true, sort: 'low', q: 'gym' });
  assert.deepEqual(fromParams(toParams(f)), f);
});
t('route category is merged in', () => assert.deepEqual(fromParams(new URLSearchParams(), 'hoodies').cats, ['hoodies']));

// ---- GST invoice ----
t('gst: intra-state splits into CGST + SGST', () => { const g = gstBreakup(1050, 5, 'Tamil Nadu', 'Tamil Nadu'); assert.equal(g.taxable, 1000); assert.equal(g.cgst, 25); assert.equal(g.sgst, 25); assert.equal(g.igst, 0); });
t('gst: inter-state uses IGST', () => { const g = gstBreakup(1050, 5, 'Kerala', 'Tamil Nadu'); assert.equal(g.igst, 50); assert.equal(g.cgst + g.sgst, 0); });
t('gst: odd amounts still add up to the total', () => { const g = gstBreakup(999, 5, 'Tamil Nadu', 'Tamil Nadu'); assert.equal(Math.round((g.taxable + g.cgst + g.sgst) * 100) / 100, 999); });
t('amount in words (Indian system)', () => { assert.equal(amountInWords(1234.5), 'Rupees One Thousand Two Hundred Thirty Four and Fifty Paise Only'); assert.equal(amountInWords(250000), 'Rupees Two Lakh Fifty Thousand Only'); assert.equal(amountInWords(0), 'Rupees Zero Only'); });

// ---- delivery check ----
t('pincode validation', () => { assert.ok(isValidPincode('641001')); assert.ok(!isValidPincode('041001')); assert.ok(!isValidPincode('64100')); });
t('Tamil Nadu pincode detection', () => { assert.ok(isTamilNaduPincode('641604')); assert.ok(isTamilNaduPincode('600001')); assert.ok(!isTamilNaduPincode('560001')); assert.ok(!isTamilNaduPincode('682001')); });
t('delivery ETA parsing with fallback', () => { assert.deepEqual(parseEta('3-5', { minDays: 1, maxDays: 2 }), { minDays: 3, maxDays: 5 }); assert.deepEqual(parseEta('soon', { minDays: 1, maxDays: 2 }), { minDays: 1, maxDays: 2 }); });
// ---- environment checks (shared/envSpec.ts) ----
const jwt = (role: string) => `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ role })).toString('base64url')}.sig`;
const goodEnv = {
  SUPABASE_URL: 'https://abcd1234.supabase.co', VITE_SUPABASE_URL: 'https://abcd1234.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: jwt('service_role'), VITE_SUPABASE_ANON_KEY: jwt('anon'),
  RAZORPAY_KEY_ID: 'rzp_test_AbC123xyz789', RAZORPAY_KEY_SECRET: 'secretvalue123', RAZORPAY_WEBHOOK_SECRET: 'whsec_value_456',
  RESEND_API_KEY: 're_realkey123', MAIL_FROM: 'Aureson Apparels <orders@auresonapparels.com>', SITE_URL: 'https://www.auresonapparels.com', VITE_SITE_URL: 'https://www.auresonapparels.com',
  NEWSLETTER_SECRET: 'n'.repeat(32), CRON_SECRET: 'c'.repeat(32),
};
const bad = (env: Record<string, string>, name: string) => checkEnv({ ...goodEnv, ...env }).some((f) => f.level === 'error' && f.name === name);
t('env: a complete, correct setup has no errors', () => assert.ok(!checkEnv(goodEnv).some((f) => f.level === 'error')));
t('env: missing required variables are reported', () => { const f = checkEnv({}); assert.ok(['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'RAZORPAY_KEY_SECRET', 'RAZORPAY_WEBHOOK_SECRET'].every((k) => f.some((x) => x.level === 'error' && x.name === k))); });
t('env: .env.example placeholders count as not set', () => assert.ok(bad({ RAZORPAY_KEY_SECRET: 'YOUR_RAZORPAY_KEY_SECRET' }, 'RAZORPAY_KEY_SECRET') && bad({ SUPABASE_URL: '', VITE_SUPABASE_URL: '' }, 'SUPABASE_URL')));
t('env: service_role key in the browser variable is a critical error', () => assert.ok(bad({ VITE_SUPABASE_ANON_KEY: jwt('service_role') }, 'VITE_SUPABASE_ANON_KEY')));
t('env: same key in both places is a critical error', () => assert.ok(bad({ VITE_SUPABASE_ANON_KEY: goodEnv.SUPABASE_SERVICE_ROLE_KEY }, 'VITE_SUPABASE_ANON_KEY')));
t('env: new-style sb_secret key in the browser is caught', () => assert.ok(bad({ VITE_SUPABASE_ANON_KEY: 'sb_secret_abc123' }, 'VITE_SUPABASE_ANON_KEY')));
t('env: anon key used as the server key is caught', () => assert.ok(bad({ SUPABASE_SERVICE_ROLE_KEY: jwt('anon') }, 'SUPABASE_SERVICE_ROLE_KEY')));
t('env: any VITE_ variable holding a secret value is caught', () => assert.ok(bad({ VITE_RAZORPAY_KEY_ID: 'secretvalue123' }, 'VITE_RAZORPAY_KEY_ID')));
t('env: server and browser pointing at different databases is an error', () => assert.ok(bad({ VITE_SUPABASE_URL: 'https://other.supabase.co' }, 'VITE_SUPABASE_URL')));
t('env: Razorpay key must look like rzp_test_ / rzp_live_', () => assert.ok(bad({ RAZORPAY_KEY_ID: 'not-a-key' }, 'RAZORPAY_KEY_ID')));
t('env: an untouched copy of .env.example is NOT accepted as configured', () => {
  const example: Record<string, string> = {};
  for (const line of fs.readFileSync('.env.example', 'utf8').split(/\r?\n/)) { const m = line.match(/^([A-Z_]+)=(.*)$/); if (m) example[m[1]] = m[2]; }
  const f = checkEnv(example);
  for (const k of ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY', 'RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'RAZORPAY_WEBHOOK_SECRET'])
    assert.ok(f.some((x) => x.level === 'error' && x.name === k), `${k} placeholder was accepted`);
  assert.ok(f.some((x) => x.name === 'NEWSLETTER_SECRET') && f.some((x) => x.name === 'CRON_SECRET'), 'random-string placeholders were accepted');
});
t('env: findings never contain secret values', () => { const f = JSON.stringify(checkEnv({ ...goodEnv, VITE_SUPABASE_ANON_KEY: jwt('service_role') })); assert.ok(!f.includes('secretvalue123') && !f.includes(goodEnv.SUPABASE_SERVICE_ROLE_KEY)); });
// ---- reference artwork and the example catalogue ----
t('artwork: a category and product name pick the matching garment', () => {
  const g = (name: string, categorySlug?: string, bodyPart?: string) => garmentFor({ name, categorySlug, bodyPart });
  assert.equal(g('Heavyweight Hoodie', 'hoodies', 'upper'), 'hoodie');
  assert.equal(g('Track Jacket', 'jackets', 'upper'), 'jacket');
  assert.equal(g('Dry-fit Sport Polo', 'dryfit-polos', 'upper'), 'polo');
  assert.equal(g('Gym Tank Top', 'tank-tops', 'upper'), 'tank');
  assert.equal(g('Stringer Vest', 'stringers', 'upper'), 'tank');
  assert.equal(g('Oversize Drop Shoulder Tee', 'oversize', 'upper'), 'oversize');
  assert.equal(g('Active Performance Tee', 'active', 'upper'), 'active');
  assert.equal(g('Aureson Comfort Tee', 'comfort-tees', 'upper'), 'tee');
  assert.equal(g('Track Pants', 'tracks', 'lower'), 'pants');
  assert.equal(g('Hybrid Shorts', 'hybrid-shorts', 'lower'), 'shorts');
  assert.equal(g('Something new', undefined, 'lower'), 'shorts');
  assert.equal(g('Something new'), 'tee');
});
t('example catalogue: valid slugs, unique, prices below MRP, every garment type shown', () => {
  const slugs = SAMPLE_PRODUCTS.map((p) => p.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const p of SAMPLE_PRODUCTS) {
    assert.match(p.slug, /^sample-[a-z0-9-]+$/); assert.ok(p.name.length >= 2 && p.name.length <= 160); assert.ok(p.price > 0 && p.price < p.mrp, p.slug);
    assert.ok(p.gsm >= 80 && p.gsm <= 600, p.slug); assert.ok(p.colours.length >= 3 && SIZES.length === 5); assert.ok((p.discount ?? 0) >= 0 && (p.discount ?? 0) <= 90);
  }
  const kinds = new Set(SAMPLE_PRODUCTS.map((p) => garmentFor({ name: p.name, categorySlug: p.category, bodyPart: /shorts|tracks/.test(p.category) ? 'lower' : 'upper' })));
  for (const k of ['tee', 'oversize', 'polo', 'active', 'hoodie', 'jacket', 'tank', 'shorts', 'pants']) assert.ok(kinds.has(k as never), 'no sample product draws as ' + k);
});

// ---- Vercel deployment shape ----
t('deploy: api/ holds at most 12 function files (the free Hobby plan refuses more), and vercel.json only names files that exist', () => {
  const fns = fs.readdirSync('api').filter((f) => /\.(ts|js|mjs)$/.test(f));
  assert.ok(fns.length >= 1 && fns.length <= 12, `api/ has ${fns.length} files; each one is a Vercel function and Hobby allows 12. Add endpoints to server/routes.ts instead.`);
  const v = JSON.parse(fs.readFileSync('vercel.json', 'utf8')) as { functions?: Record<string, unknown> };
  for (const f of Object.keys(v.functions ?? {})) assert.ok(fs.existsSync(f), `vercel.json names ${f}, which does not exist`);
});
t('deploy: every server handler is routed, and robots, sitemap and /api/* are rewritten to the router', async () => {
  const { ROUTES } = await import('../server/routes');
  const handlers = fs.readdirSync('server').filter((f) => f.endsWith('.ts') && !f.startsWith('_') && !['adapter.ts', 'types.ts', 'routes.ts'].includes(f)).map((f) => f.replace(/\.ts$/, '')).sort();
  assert.deepEqual(Object.keys(ROUTES).sort(), handlers);
  const rw = (JSON.parse(fs.readFileSync('vercel.json', 'utf8')) as { rewrites: { source: string; destination: string }[] }).rewrites;
  const dest = (src: string) => rw.find((r) => r.source === src)?.destination;
  assert.equal(dest('/sitemap.xml'), '/api/router?route=sitemap');
  assert.equal(dest('/robots.txt'), '/api/router?route=robots');
  assert.equal(dest('/api/:path*'), '/api/router?route=:path*');
  assert.ok(rw.findIndex((r) => r.source === '/api/:path*') < rw.findIndex((r) => r.destination === '/index.html'), 'the SPA fallback must come last');
});
t('deploy: the router answers an unknown endpoint with 404 and runs a known one', async () => {
  const router = (await import('../api/router')).default;
  const call = async (url: string) => {
    let status = 0; let body = '';
    const req = Object.assign((async function* () { /* no body */ })(), { url, method: 'GET', headers: {} });
    const res = { statusCode: 200, setHeader() { /* ignored */ }, end(b?: string) { body = String(b ?? ''); } };
    await router(req as never, res as never); status = res.statusCode; return { status, body };
  };
  assert.equal((await call('/api/router?route=nope')).status, 404);
  assert.equal((await call('/api/router')).status, 404);
  const robots = await call('/api/router?route=robots');
  assert.equal(robots.status, 200); assert.match(robots.body, /User-agent/);
});

await Promise.all(pending);
console.log(`\n${n} checks passed`);
