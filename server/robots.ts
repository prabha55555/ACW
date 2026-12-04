import type { Handler } from './types.js';
import { siteUrl } from './_mail.js';

export const handler: Handler = async () => ({
  statusCode: 200, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  body: `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /staff-login\nDisallow: /account\nDisallow: /orders\nDisallow: /checkout\nDisallow: /cart\nDisallow: /invoice/\n${siteUrl() ? `Sitemap: ${siteUrl()}/sitemap.xml\n` : ''}`,
});
