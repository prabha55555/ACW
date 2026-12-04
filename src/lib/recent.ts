import { useEffect, useState } from 'react';
const KEY = 'aureson.recent.v1'; const MAX = 12;
export function getRecent(): string[] { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, MAX) : []; } catch { return []; } }
export function pushRecent(slug: string) { try { const l = [slug, ...getRecent().filter((x) => x !== slug)].slice(0, MAX); localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* storage unavailable */ } }
export function useRecent(): string[] { const [l, setL] = useState<string[]>([]); useEffect(() => setL(getRecent()), []); return l; }
