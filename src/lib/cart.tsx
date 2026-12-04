import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { priceLines, type BulkTier } from '../../shared/pricing';

export interface CartLine {
  variantId: string; productId: string; slug: string; name: string; size: string; color: string;
  price: number; /* list price per piece (base) */ discountPercent?: number; bulkTiers?: BulkTier[];
  image: string | null; quantity: number; stock: number; madeToOrder: boolean; weightGrams: number; minQty: number;
}
export interface PricedCartLine extends CartLine { unit: number; percent: number; lineTotal: number }
interface CartCtx {
  lines: CartLine[]; priced: PricedCartLine[]; count: number; subtotal: number; listTotal: number; savings: number; bump: number;
  add: (l: CartLine) => void; setQty: (variantId: string, q: number) => void; remove: (variantId: string) => void; clear: () => void;
}
const KEY = 'aureson.cart.v1';
const Ctx = createContext<CartCtx | null>(null);

/** Prices a set of lines with the shared pricing rules (discounts, bulk tiers). Used by the cart and by Buy now. */
export function priceCart(lines: CartLine[]) {
  const p = priceLines(lines.map((l) => ({ productId: l.productId, basePrice: l.price, quantity: l.quantity, discount_percent: l.discountPercent ?? 0, bulk_tiers: l.bulkTiers ?? [] })));
  const priced = lines.map((l, i) => ({ ...l, unit: p.lines[i].unit, percent: p.lines[i].percent, lineTotal: p.lines[i].lineTotal }));
  return { priced, subtotal: p.subtotal, listTotal: p.listTotal, savings: Math.round((p.listTotal - p.subtotal) * 100) / 100 };
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(() => {
    try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
  });
  const [bump, setBump] = useState(0);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch { /* storage unavailable */ } }, [lines]);

  const value = useMemo<CartCtx>(() => {
    const { priced, subtotal, listTotal, savings } = priceCart(lines);
    return {
      lines, priced, bump, subtotal, listTotal, savings,
      count: lines.reduce((s, l) => s + l.quantity, 0),
      add: (l) => {
        setBump((b) => b + 1);
        setLines((prev) => {
          const ex = prev.find((x) => x.variantId === l.variantId);
          const cap = (q: number) => (l.madeToOrder ? q : Math.min(q, l.stock));
          if (ex) return prev.map((x) => (x.variantId === l.variantId ? { ...x, ...l, quantity: cap(x.quantity + l.quantity) } : x));
          return [...prev, { ...l, quantity: cap(l.quantity) }];
        });
      },
      setQty: (id, q) => setLines((prev) => prev.map((x) => x.variantId === id ? { ...x, quantity: Math.max(1, Math.min(q, x.madeToOrder ? 500 : x.stock || 1)) } : x)),
      remove: (id) => setLines((prev) => prev.filter((x) => x.variantId !== id)),
      clear: () => setLines([]),
    };
  }, [lines, bump]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useCart outside CartProvider');
  return c;
}
