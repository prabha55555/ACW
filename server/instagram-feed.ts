import type { Handler } from './types.js';

/** Optional auto-feed. Needs INSTAGRAM_ACCESS_TOKEN (Instagram API, business/creator account). Without it the site shows the posts you add in Admin. */
export const handler: Handler = async () => {
  const token = process.env.INSTAGRAM_ACCESS_TOKEN;
  const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600' };
  if (!token) return { statusCode: 200, headers, body: JSON.stringify({ items: [] }) };
  try {
    const res = await fetch(`https://graph.instagram.com/me/media?fields=id,media_type,media_url,thumbnail_url,permalink&limit=8&access_token=${encodeURIComponent(token)}`);
    if (!res.ok) { console.error('Instagram feed error', res.status); return { statusCode: 200, headers, body: JSON.stringify({ items: [] }) }; }
    const j = (await res.json()) as { data?: { media_type: string; media_url?: string; thumbnail_url?: string; permalink: string }[] };
    const items = (j.data ?? []).map((m) => ({ image: m.media_type === 'VIDEO' ? m.thumbnail_url : m.media_url, video: m.media_type === 'VIDEO' ? m.media_url : undefined, link: m.permalink })).filter((x) => x.image && x.link);
    return { statusCode: 200, headers, body: JSON.stringify({ items }) };
  } catch (e) { console.error('instagram-feed failed', e); return { statusCode: 200, headers, body: JSON.stringify({ items: [] }) }; }
};
