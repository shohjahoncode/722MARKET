"use client";
import Link from "next/link";
import type { Product } from "@/lib/types";
import { finalPrice, money, num } from "@/lib/format";
import { stepFor, useCart } from "./CartProvider";
import { LogoMark } from "./Logo";

export function ProductImage({ src, alt, className = "" }: { src: string | null; alt: string; className?: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} loading="lazy" className={`h-full w-full object-cover ${className}`} />;
  }
  return (
    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-50 to-white" aria-label={alt}>
      <LogoMark size={56} className="opacity-25" />
    </div>
  );
}

export function QtyStepper({ product }: { product: Product }) {
  const { qtyOf, setQty, add } = useCart();
  const q = qtyOf(product.id);
  const step = stepFor(product.unit);
  const out = Number(product.stock) <= 0;
  if (out) return <button disabled className="btn-ghost w-full">Tugagan</button>;
  if (q <= 0) return <button onClick={() => add(product)} className="btn-primary w-full">Savatga qo‘shish</button>;
  return (
    <div className="flex items-center justify-between rounded-xl bg-brand-50 p-1 ring-1 ring-brand-100">
      <button aria-label="Kamaytirish" onClick={() => setQty(product.id, q - step)} className="grid h-9 w-9 place-items-center rounded-lg bg-white text-lg font-bold text-brand-700 shadow-sm hover:bg-brand-100">−</button>
      <span className="text-sm font-bold text-brand-800">{num(q)} <span className="font-medium text-brand-600">{product.unit}</span></span>
      <button aria-label="Ko‘paytirish" disabled={q >= Number(product.stock)} onClick={() => add(product)} className="grid h-9 w-9 place-items-center rounded-lg bg-brand-600 text-lg font-bold text-white shadow-sm hover:bg-brand-700 disabled:opacity-40">+</button>
    </div>
  );
}

export function ProductCard({ p }: { p: Product }) {
  const fp = finalPrice(p.price, p.discount_percent);
  const stock = Number(p.stock);
  const low = stock > 0 && stock <= Number(p.low_stock_threshold);
  return (
    <article className="group card flex flex-col overflow-hidden transition duration-300 hover:-translate-y-0.5 hover:shadow-lift">
      <Link href={`/mahsulot/${p.slug}`} className="relative block aspect-square overflow-hidden bg-surface">
        <div className="h-full w-full transition duration-500 group-hover:scale-105"><ProductImage src={p.image_url} alt={p.name} /></div>
        {p.discount_percent > 0 && (
          <span className="absolute left-2.5 top-2.5 rounded-lg bg-accent-500 px-2 py-1 text-xs font-bold text-white shadow">−{p.discount_percent}%</span>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-3.5">
        <Link href={`/mahsulot/${p.slug}`} className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug hover:text-brand-600">{p.name}</Link>
        <p className="mt-1 text-xs text-slate-500">{p.weight ?? `1 ${p.unit}`}</p>
        <p className={`mt-1 text-xs font-medium ${stock <= 0 ? "text-accent-600" : low ? "text-amber-600" : "text-emerald-600"}`}>
          {stock <= 0 ? "Omborda yo‘q" : low ? `Kam qoldi: ${num(stock)} ${p.unit}` : "Mavjud"}
        </p>
        <div className="mt-2 flex items-baseline gap-2">
          <span className={`text-lg font-extrabold ${p.discount_percent > 0 ? "text-accent-600" : "text-navy"}`}>{money(fp)}</span>
          {p.discount_percent > 0 && <span className="text-xs text-slate-400 line-through">{money(p.price)}</span>}
        </div>
        <div className="mt-3 pt-0.5 sm:mt-auto"><QtyStepper product={p} /></div>
      </div>
    </article>
  );
}

export const ProductGrid = ({ items }: { items: Product[] }) => (
  <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
    {items.map((p) => <ProductCard key={p.id} p={p} />)}
  </div>
);

export const EmptyState = ({ title, text, href, cta }: { title: string; text?: string; href?: string; cta?: string }) => (
  <div className="card flex flex-col items-center px-6 py-14 text-center">
    <LogoMark size={72} className="opacity-30" />
    <h3 className="mt-4 text-lg font-bold">{title}</h3>
    {text && <p className="mt-1 max-w-md text-sm text-slate-500">{text}</p>}
    {href && <Link href={href} className="btn-primary mt-5">{cta ?? "Bosh sahifaga"}</Link>}
  </div>
);

export const ProductGridSkeleton = ({ n = 10 }: { n?: number }) => (
  <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
    {Array.from({ length: n }).map((_, i) => (
      <div key={i} className="card overflow-hidden"><div className="skeleton aspect-square rounded-none" /><div className="space-y-2 p-3.5"><div className="skeleton h-4 w-4/5" /><div className="skeleton h-3 w-1/3" /><div className="skeleton h-6 w-1/2" /><div className="skeleton h-10 w-full" /></div></div>
    ))}
  </div>
);
