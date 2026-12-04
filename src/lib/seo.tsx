import { useEffect } from 'react';
import { useContent } from './content';

const base = () => ((import.meta.env.VITE_SITE_URL as string | undefined) || window.location.origin).replace(/\/$/, '');
function setMeta(attr: 'name' | 'property', key: string, value: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
  el.setAttribute('content', value);
}
export interface SeoProps { title?: string; description?: string; image?: string | null; path?: string; type?: 'website' | 'product'; noindex?: boolean; jsonLd?: Record<string, unknown> | null }

/** Sets the page title, description, social-share tags, canonical URL and optional JSON-LD for the current page. */
export function useSeo({ title, description, image, path, type = 'website', noindex, jsonLd }: SeoProps) {
  const defTitle = useContent('site_meta_title'); const defDesc = useContent('site_meta_description'); const defImg = useContent('og_image');
  const ld = jsonLd ? JSON.stringify(jsonLd) : '';
  useEffect(() => {
    const t = title ? `${title} | Aureson Apparels` : defTitle;
    const d = (description || defDesc).replace(/\s+/g, ' ').trim().slice(0, 300);
    const img = image || defImg; const abs = img.startsWith('http') ? img : base() + (img.startsWith('/') ? img : '/' + img);
    const url = base() + (path ?? window.location.pathname);
    document.title = t;
    setMeta('name', 'description', d); setMeta('name', 'robots', noindex ? 'noindex,nofollow' : 'index,follow');
    setMeta('property', 'og:title', t); setMeta('property', 'og:description', d); setMeta('property', 'og:image', abs); setMeta('property', 'og:url', url);
    setMeta('property', 'og:type', type === 'product' ? 'product' : 'website'); setMeta('property', 'og:site_name', 'Aureson Apparels');
    setMeta('name', 'twitter:card', 'summary_large_image');
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.appendChild(link); }
    link.href = url;
    let sc = document.getElementById('ld-json') as HTMLScriptElement | null;
    if (ld) { if (!sc) { sc = document.createElement('script'); sc.id = 'ld-json'; sc.type = 'application/ld+json'; document.head.appendChild(sc); } sc.textContent = ld; } else sc?.remove();
    return () => { document.getElementById('ld-json')?.remove(); };
  }, [title, description, image, path, type, noindex, ld, defTitle, defDesc, defImg]);
}
export const siteBase = base;
