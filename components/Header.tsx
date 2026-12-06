"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import type { Category } from "@/lib/types";
import { Logo } from "./Logo";
import { useCart } from "./CartProvider";

const Icon = ({ d, className = "h-6 w-6" }: { d: string; className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden><path d={d} /></svg>
);
const I = {
  search: "M21 21l-4.3-4.3M11 18a7 7 0 100-14 7 7 0 000 14z",
  cart: "M3 4h2l2.4 11.2a1 1 0 001 .8h8.9a1 1 0 001-.8L20 8H6M9 20.5a.5.5 0 100-1 .5.5 0 000 1zM17 20.5a.5.5 0 100-1 .5.5 0 000 1z",
  home: "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10",
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  box: "M21 8l-9-5-9 5v8l9 5 9-5V8zM3 8l9 5 9-5M12 13v8",
  tag: "M20.6 13.4l-7.2 7.2a2 2 0 01-2.8 0L3 13V3h10l7.6 7.6a2 2 0 010 2.8zM7.5 7.5h.01",
};

function SearchBox({ className = "" }: { className?: string }) {
  const router = useRouter();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get("q") ?? "");
  return (
    <form role="search" onSubmit={(e) => { e.preventDefault(); router.push(q.trim() ? `/mahsulotlar?q=${encodeURIComponent(q.trim())}` : "/mahsulotlar"); }} className={`relative ${className}`}>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Mahsulot qidirish…" aria-label="Mahsulot qidirish"
        className="w-full rounded-xl border-2 border-brand-600 bg-white py-2.5 pl-4 pr-14 text-sm outline-none placeholder:text-slate-400 focus:ring-4 focus:ring-brand-100" />
      <button aria-label="Qidirish" className="absolute inset-y-0 right-0 m-0.5 grid w-12 place-items-center rounded-[10px] bg-brand-600 text-white hover:bg-brand-700"><Icon d={I.search} className="h-5 w-5" /></button>
    </form>
  );
}

export function Header({ categories, phone, workHours }: { categories: Category[]; phone: string; workHours: string }) {
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  const top = categories.filter((c) => !c.parent_id);
  return (
    <header className="sticky top-0 z-40 bg-white/95 shadow-sm backdrop-blur">
      <div className="hidden bg-brand-700 text-xs text-brand-50 md:block">
        <div className="container-x flex h-8 items-center justify-between">
          <span>📍 Xorazm viloyati, Xonqa tumani · {workHours}</span>
          <span className="flex gap-5"><Link href="/chegirmalar" className="hover:underline">Chegirmalar</Link><Link href="/buyurtmalarim" className="hover:underline">Buyurtmani kuzatish</Link><a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="font-semibold hover:underline">{phone}</a></span>
        </div>
      </div>
      <div className="container-x flex h-16 items-center gap-3 md:h-20 md:gap-6">
        <Logo size={44} />
        <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="btn-primary hidden !px-4 lg:inline-flex"><Icon d={I.grid} className="h-5 w-5" />Kategoriyalar</button>
        <Suspense fallback={<div className="hidden flex-1 md:block" />}><SearchBox className="hidden flex-1 md:block" /></Suspense>
        <nav className="ml-auto flex items-center gap-1">
          <Link href="/buyurtmalarim" className="hidden flex-col items-center rounded-xl px-3 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-surface lg:flex"><Icon d={I.box} />Buyurtmalarim</Link>
          <Link href="/savat" className="relative flex flex-col items-center rounded-xl px-3 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-surface" aria-label="Savat">
            <Icon d={I.cart} /><span className="hidden sm:block">Savat</span>
            {count > 0 && <span className="absolute right-1 top-0 grid h-5 min-w-5 place-items-center rounded-full bg-accent-500 px-1 text-[11px] font-bold text-white">{count}</span>}
          </Link>
        </nav>
      </div>
      <div className="container-x pb-3 md:hidden"><Suspense><SearchBox /></Suspense></div>

      {open && (
        <div className="absolute inset-x-0 top-full hidden border-t bg-white shadow-xl lg:block" onMouseLeave={() => setOpen(false)}>
          <div className="container-x grid grid-cols-4 gap-x-6 gap-y-1 py-5">
            {top.map((c) => <Link key={c.id} href={`/kategoriya/${c.slug}`} onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-brand-50 hover:text-brand-700">{c.name}</Link>)}
          </div>
        </div>
      )}
      <div className="hidden border-t border-slate-100 lg:block">
        <div className="container-x no-scrollbar flex h-11 items-center gap-1 overflow-x-auto text-sm">
          {top.slice(0, 9).map((c) => <Link key={c.id} href={`/kategoriya/${c.slug}`} className="shrink-0 rounded-lg px-3 py-1.5 font-medium text-slate-600 hover:bg-brand-50 hover:text-brand-700">{c.name}</Link>)}
          <Link href="/kategoriyalar" className="ml-auto shrink-0 font-semibold text-brand-600 hover:underline">Barchasi →</Link>
        </div>
      </div>
    </header>
  );
}

export function MobileNav() {
  const path = usePathname();
  const { count } = useCart();
  const items = [
    { href: "/", label: "Bosh sahifa", d: I.home }, { href: "/kategoriyalar", label: "Kategoriyalar", d: I.grid },
    { href: "/chegirmalar", label: "Chegirmalar", d: I.tag }, { href: "/savat", label: "Savat", d: I.cart }, { href: "/buyurtmalarim", label: "Buyurtmalar", d: I.box },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label="Asosiy navigatsiya">
      <ul className="grid grid-cols-5">
        {items.map((it) => {
          const active = it.href === "/" ? path === "/" : path.startsWith(it.href);
          return (
            <li key={it.href}>
              <Link href={it.href} className={`relative flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium ${active ? "text-brand-600" : "text-slate-500"}`}>
                <Icon d={it.d} className="h-6 w-6" />{it.label}
                {it.href === "/savat" && count > 0 && <span className="absolute right-4 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-accent-500 px-1 text-[10px] font-bold text-white">{count}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
