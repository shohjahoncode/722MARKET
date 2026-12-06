import Link from "next/link";
import type { Category, Settings } from "@/lib/types";
import { Logo } from "./Logo";

export function Footer({ s, categories }: { s: Settings; categories: Category[] }) {
  return (
    <footer className="mt-16 bg-navy text-slate-300">
      <div className="container-x grid gap-10 py-12 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo size={56} light />
          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">{s.about}</p>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-white">Kategoriyalar</h3>
          <ul className="space-y-2 text-sm">
            {categories.filter((c) => !c.parent_id).slice(0, 6).map((c) => <li key={c.id}><Link className="hover:text-white" href={`/kategoriya/${c.slug}`}>{c.name}</Link></li>)}
            <li><Link className="font-semibold text-white" href="/kategoriyalar">Barcha kategoriyalar →</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-white">Aloqa</h3>
          <ul className="space-y-2 text-sm">
            <li>📞 <a className="hover:text-white" href={`tel:${s.phone?.replace(/[^+\d]/g, "")}`}>{s.phone}</a></li>
            <li>📍 {s.address}</li>
            <li>🕗 {s.work_hours}</li>
            {s.instagram && <li><a className="hover:text-white" href={s.instagram} target="_blank" rel="noopener noreferrer">Instagram</a></li>}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-slate-500">© {new Date().getFullYear()} 722 MARKET. Barcha huquqlar himoyalangan.</div>
    </footer>
  );
}
