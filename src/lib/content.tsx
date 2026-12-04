import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { supabase, isSupabaseConfigured } from './supabase';
import { FIELD_MAP, parseJsonList } from './contentRegistry';
import { SITE } from './config';

interface Ctx { get: (key: string) => string; reload: () => Promise<void> }
const C = createContext<Ctx>({ get: (k) => FIELD_MAP[k]?.default ?? '', reload: async () => undefined });

/** Loads admin-edited text/image values once. Falls back to the defaults in contentRegistry.ts. */
export function ContentProvider({ children }: { children: ReactNode }) {
  const [map, setMap] = useState<Record<string, string>>({});
  const reload = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    const { data } = await supabase.from('site_content').select('key,value');
    if (data) setMap(Object.fromEntries(data.map((r) => [r.key as string, r.value as string])));
  }, []);
  useEffect(() => { reload(); }, [reload]);
  const value = useMemo<Ctx>(() => ({ get: (k) => (map[k] !== undefined && map[k] !== '' ? map[k] : FIELD_MAP[k]?.default ?? ''), reload }), [map, reload]);
  return <C.Provider value={value}>{children}</C.Provider>;
}

export const useContent = (key: string) => useContext(C).get(key);
export const useContentReload = () => useContext(C).reload;
export function useContentList<T>(key: string): T[] { const raw = useContext(C).get(key); return useMemo(() => parseJsonList<T>(raw, FIELD_MAP[key]?.default ?? '[]'), [raw, key]); }

/** Contact details + WhatsApp helper, admin-editable with env/default fallbacks. */
export function useSite() {
  const g = useContext(C).get;
  return useMemo(() => {
    const whatsapp = (g('contact_whatsapp') || SITE.whatsapp).replace(/\D/g, '');
    return {
      email: g('contact_email'), phone: g('contact_phone'), whatsapp, instagram: g('contact_instagram'), indiamart: g('contact_indiamart') || SITE.indiamart,
      address: g('contact_address'), logo: g('logo_url') || '/logo-mark.png', tagline: g('brand_tagline'),
      wa: (text: string) => `https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`,
    };
  }, [g]);
}
