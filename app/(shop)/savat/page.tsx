"use client";
import Link from "next/link";
import { useCart, stepFor } from "@/components/CartProvider";
import { EmptyState, ProductImage } from "@/components/ProductCard";
import { money, num } from "@/lib/format";

export default function CartPage() {
  const { lines, ready, subtotal, delivery, total, cfg, setQty, remove, clear } = useCart();

  if (!ready) return <div className="container-x py-8"><div className="skeleton h-8 w-40" /><div className="skeleton mt-6 h-32 w-full" /><div className="skeleton mt-3 h-32 w-full" /></div>;
  if (!lines.length) return <div className="container-x py-12"><EmptyState title="Savatingiz bo‘sh" text="Mahsulotlarni tanlab, savatga qo‘shing." href="/mahsulotlar" cta="Xaridni boshlash" /></div>;

  const toFree = cfg.freeFrom > 0 ? Math.max(0, cfg.freeFrom - subtotal) : 0;
  return (
    <div className="container-x py-8">
      <div className="mb-6 flex items-center justify-between"><h1 className="text-2xl font-extrabold sm:text-3xl">Savat</h1><button onClick={clear} className="text-sm font-medium text-accent-600 hover:underline">Savatni tozalash</button></div>
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <ul className="space-y-3">
          {lines.map((l) => {
            const step = stepFor(l.unit);
            return (
              <li key={l.id} className="card flex gap-4 p-3 sm:p-4">
                <Link href={`/mahsulot/${l.slug}`} className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-surface"><ProductImage src={l.image_url} alt={l.name} /></Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex justify-between gap-3">
                    <Link href={`/mahsulot/${l.slug}`} className="line-clamp-2 text-sm font-semibold hover:text-brand-600">{l.name}</Link>
                    <button onClick={() => remove(l.id)} aria-label="O‘chirish" className="text-slate-400 hover:text-accent-600">✕</button>
                  </div>
                  <p className="text-xs text-slate-500">{l.weight ?? `1 ${l.unit}`} · {money(l.price)} / {l.unit}</p>
                  <div className="mt-auto flex items-center justify-between pt-2">
                    <div className="flex items-center gap-1 rounded-xl bg-brand-50 p-1 ring-1 ring-brand-100">
                      <button aria-label="Kamaytirish" onClick={() => setQty(l.id, l.qty - step)} className="grid h-8 w-8 place-items-center rounded-lg bg-white font-bold text-brand-700 shadow-sm">−</button>
                      <span className="min-w-14 text-center text-sm font-bold text-brand-800">{num(l.qty)} {l.unit}</span>
                      <button aria-label="Ko‘paytirish" disabled={l.qty >= l.max} onClick={() => setQty(l.id, l.qty + step)} className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 font-bold text-white shadow-sm disabled:opacity-40">+</button>
                    </div>
                    <span className="text-base font-extrabold">{money(l.price * l.qty)}</span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <aside className="card h-fit p-5 lg:sticky lg:top-28">
          <h2 className="text-lg font-bold">Buyurtma xulosasi</h2>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">Mahsulotlar</dt><dd className="font-semibold">{money(subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Yetkazib berish</dt><dd className="font-semibold">{delivery === 0 ? <span className="text-emerald-600">Bepul</span> : money(delivery)}</dd></div>
            <div className="flex justify-between border-t pt-3 text-base"><dt className="font-bold">Jami</dt><dd className="font-extrabold text-brand-700">{money(total)}</dd></div>
          </dl>
          {toFree > 0 && <p className="mt-3 rounded-xl bg-brand-50 p-3 text-xs text-brand-800">Yana <b>{money(toFree)}</b> lik xarid qiling — yetkazib berish <b>bepul</b> bo‘ladi.</p>}
          <Link href="/buyurtma" className="btn-red mt-5 w-full !py-3 text-base">Buyurtma berish</Link>
          <Link href="/mahsulotlar" className="btn-ghost mt-2 w-full">Xaridni davom ettirish</Link>
        </aside>
      </div>
    </div>
  );
}
