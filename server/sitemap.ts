import type { Handler } from './types.js';
import { adminClient, env } from './_lib.js';
import { esc, siteUrl } from './_mail.js';

const STATIC = ['/', '/shop', '/custom-tshirts', '/services', '/bulk-enquiry', '/reviews', '/about', '/faq', '/contact', '/shipping-policy', '/returns-policy', '/privacy-policy', '/terms'];

export const handler: Handler = async () => {
  const base = siteUrl();
  try {
    const db = adminClient(); void env;
    const [{ data: products }, { data: cats }] = await Promise.all([
      db.from('products').select('slug, created_at, updated_at').eq('is_active', true),
      db.from('categories').select('slug').eq('is_active', true),
    ]);
    const url = (loc: string, lastmod?: string) => `<url><loc>${esc(base + loc)}</loc>${lastmod ? `<lastmod>${esc(lastmod.slice(0, 10))}</lastmod>` : ''}</url>`;
    const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${STATIC.map((p) => url(p)).join('')}${(cats ?? []).map((c: any) => url(`/shop?cat=${c.slug}`)).join('')}${(products ?? []).map((p: any) => url(`/product/${p.slug}`, p.updated_at || p.created_at)).join('')}</urlset>`;
    return { statusCode: 200, headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' }, body: xml };
  } catch (e) {
    console.error('sitemap failed', e);
    return { statusCode: 500, headers: { 'Content-Type': 'text/plain' }, body: 'Sitemap unavailable' };
  }
};
