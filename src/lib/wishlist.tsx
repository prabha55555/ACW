import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { supabase } from './supabase';
import { useAuth } from './auth';

const KEY = 'aureson.wishlist.v1';
interface Ctx { ids: string[]; has: (id: string) => boolean; toggle: (id: string) => void; count: number }
const C = createContext<Ctx>({ ids: [], has: () => false, toggle: () => undefined, count: 0 });
const readLocal = (): string[] => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch { return []; } };

/** Wishlist: kept in the browser for guests; synced to the account (and merged) once signed in. */
export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [ids, setIds] = useState<string[]>(readLocal);
  const uid = useRef<string | null>(null);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch { /* storage unavailable */ } }, [ids]);
  useEffect(() => {
    uid.current = user?.id ?? null;
    if (!user) return;
    let live = true;
    (async () => {
      const { data } = await supabase.from('wishlists').select('product_id');
      if (!live || !data) return;
      const remote = data.map((r) => r.product_id as string);
      const local = readLocal(); const merged = [...new Set([...local, ...remote])];
      const missing = merged.filter((m) => !remote.includes(m));
      if (missing.length) await supabase.from('wishlists').upsert(missing.map((product_id) => ({ user_id: user.id, product_id })), { onConflict: 'user_id,product_id', ignoreDuplicates: true });
      if (live) setIds(merged);
    })();
    return () => { live = false; };
  }, [user]);
  const idsRef = useRef(ids); idsRef.current = ids;
  const toggle = useCallback((id: string) => {
    const on = idsRef.current.includes(id);
    setIds(on ? idsRef.current.filter((x) => x !== id) : [id, ...idsRef.current]);
    const u = uid.current;
    if (u) (on ? supabase.from('wishlists').delete().eq('user_id', u).eq('product_id', id) : supabase.from('wishlists').upsert({ user_id: u, product_id: id }, { onConflict: 'user_id,product_id', ignoreDuplicates: true })).then(() => undefined, () => undefined);
  }, []);
  const value = useMemo<Ctx>(() => ({ ids, has: (id) => ids.includes(id), toggle, count: ids.length }), [ids, toggle]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
export const useWishlist = () => useContext(C);
