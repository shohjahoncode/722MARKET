"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Logo } from "../Logo";

export const NAV = [
  { href: "/admin", label: "Boshqaruv paneli" },
  { href: "/admin/mahsulotlar", label: "Mahsulotlar" },
  { href: "/admin/kategoriyalar", label: "Kategoriyalar" },
  { href: "/admin/buyurtmalar", label: "Buyurtmalar" },
  { href: "/admin/mijozlar", label: "Mijozlar" },
  { href: "/admin/aksiyalar", label: "Aksiyalar va chegirmalar" },
  { href: "/admin/ombor", label: "Ombor" },
  { href: "/admin/yetkazib-berish", label: "Yetkazib berish" },
  { href: "/admin/moliya", label: "Moliya" },
  { href: "/admin/xarajatlar", label: "Xarajatlar va foyda" },
  { href: "/admin/taminotchilar", label: "Ta’minotchilar" },
  { href: "/admin/xodimlar", label: "Xodimlar" },
  { href: "/admin/hisobotlar", label: "Hisobotlar" },
  { href: "/admin/fikrlar", label: "Mijozlar fikrlari" },
  { href: "/admin/kontent", label: "Sayt kontenti" },
  { href: "/admin/bildirishnomalar", label: "Bildirishnomalar" },
  { href: "/admin/sozlamalar", label: "Sozlamalar" },
];

export function AdminShell({ name, email, children }: { name: string; email: string; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/admin/login"); router.refresh();
  }
  const cur = NAV.find((n) => (n.href === "/admin" ? path === "/admin" : path.startsWith(n.href)));

  const sidebar = (
    <div className="flex h-full flex-col bg-navy text-slate-300">
      <div className="border-b border-white/10 p-5"><Logo size={44} light href="/admin" /></div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto p-3" aria-label="Admin menyu">
        {NAV.map((n) => {
          const active = cur?.href === n.href;
          return <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className={`block rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${active ? "bg-brand-600 text-white shadow-lift" : "hover:bg-white/10 hover:text-white"}`}>{n.label}</Link>;
        })}
      </nav>
      <div className="border-t border-white/10 p-4 text-xs">
        <p className="truncate font-semibold text-white">{name}</p><p className="truncate text-slate-400">{email}</p>
        <button onClick={logout} className="btn-red mt-3 w-full !py-2">Chiqish</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface">
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-72 lg:block">{sidebar}</aside>
      {open && <div className="fixed inset-0 z-40 lg:hidden"><div className="absolute inset-0 bg-navy/60" onClick={() => setOpen(false)} /><div className="absolute inset-y-0 left-0 w-72">{sidebar}</div></div>}
      <div className="lg:pl-72">
        <header className="no-print sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-white/90 px-4 backdrop-blur sm:px-6">
          <button className="btn-ghost !px-3 lg:hidden" onClick={() => setOpen(true)} aria-label="Menyu">☰</button>
          <h1 className="text-lg font-extrabold text-navy">{cur?.label ?? "Admin"}</h1>
          <Link href="/" target="_blank" className="btn-ghost ml-auto !py-2">Saytni ko‘rish ↗</Link>
        </header>
        <main className="p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
