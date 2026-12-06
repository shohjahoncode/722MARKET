"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { CartLine, Product } from "@/lib/types";
import { finalPrice } from "@/lib/format";

type Cfg = { deliveryFee: number; freeFrom: number; paymentMethods: string[] };
type Ctx = {
  lines: CartLine[]; ready: boolean; count: number; subtotal: number; delivery: number; total: number; cfg: Cfg;
  add: (p: Product, qty?: number) => void; setQty: (id: string, qty: number) => void; remove: (id: string) => void; clear: () => void;
  qtyOf: (id: string) => number;
};
const C = createContext<Ctx | null>(null);
const KEY = "722-cart-v1";

export const stepFor = (unit: string) => (["kg", "litr", "l"].includes(unit.toLowerCase()) ? 0.5 : 1);
const round3 = (n: number) => Math.round(n * 1000) / 1000;

export function CartProvider({ cfg, children }: { cfg: Cfg; children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try { setLines(JSON.parse(localStorage.getItem(KEY) ?? "[]")); } catch { /* bo‘sh savat */ }
    setReady(true);
  }, []);
  useEffect(() => { if (ready) try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch { /* ignore */ } }, [lines, ready]);

  const add = useCallback((p: Product, qty?: number) => {
    const step = qty ?? stepFor(p.unit);
    setLines((ls) => {
      const found = ls.find((l) => l.id === p.id);
      const max = Number(p.stock);
      if (found) return ls.map((l) => (l.id === p.id ? { ...l, qty: Math.min(round3(l.qty + step), max), max } : l));
      return [...ls, { id: p.id, slug: p.slug, name: p.name, unit: p.unit, weight: p.weight, image_url: p.image_url,
        price: finalPrice(p.price, p.discount_percent), qty: Math.min(step, max), max }];
    });
  }, []);
  const setQty = useCallback((id: string, qty: number) =>
    setLines((ls) => ls.flatMap((l) => (l.id !== id ? [l] : qty <= 0 ? [] : [{ ...l, qty: Math.min(round3(qty), l.max) }]))), []);
  const remove = useCallback((id: string) => setLines((ls) => ls.filter((l) => l.id !== id)), []);
  const clear = useCallback(() => setLines([]), []);

  const value = useMemo<Ctx>(() => {
    const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
    const delivery = lines.length === 0 ? 0 : cfg.freeFrom > 0 && subtotal >= cfg.freeFrom ? 0 : cfg.deliveryFee;
    return {
      lines, ready, cfg, count: lines.length, subtotal: Math.round(subtotal), delivery, total: Math.round(subtotal) + delivery,
      add, setQty, remove, clear, qtyOf: (id) => lines.find((l) => l.id === id)?.qty ?? 0,
    };
  }, [lines, ready, cfg, add, setQty, remove, clear]);

  return <C.Provider value={value}>{children}</C.Provider>;
}

export const useCart = () => {
  const c = useContext(C);
  if (!c) throw new Error("CartProvider topilmadi");
  return c;
};
