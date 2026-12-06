import Link from "next/link";
import type { ProductQuery } from "@/lib/catalog";
import { getProducts } from "@/lib/catalog";
import { EmptyState, ProductGrid } from "./ProductCard";

const PAGE = 20;
export type SP = { [k: string]: string | string[] | undefined };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Server komponent: filtr/saralash oddiy GET forma orqali (JS talab qilinmaydi). */
export async function CatalogView({ base, sp, query, emptyText }: { base: string; sp: SP; query: ProductQuery; emptyText?: string }) {
  const sort = one(sp.sort) ?? "yangi";
  const inStock = one(sp.mavjud) === "1";
  const disc = query.discounted || one(sp.chegirma) === "1";
  const q = one(sp.q) ?? query.q;
  const page = Math.max(1, Number(one(sp.page)) || 1);
  const { items, total } = await getProducts({ ...query, q, sort, inStock, discounted: disc, limit: PAGE, offset: (page - 1) * PAGE });
  const pages = Math.ceil(total / PAGE);
  const href = (p: number) => {
    const u = new URLSearchParams();
    if (q) u.set("q", q); if (sort !== "yangi") u.set("sort", sort); if (inStock) u.set("mavjud", "1"); if (one(sp.chegirma) === "1") u.set("chegirma", "1"); if (p > 1) u.set("page", String(p));
    const s = u.toString(); return s ? `${base}?${s}` : base;
  };

  return (
    <>
      <form method="get" action={base} className="card mb-5 flex flex-wrap items-center gap-3 p-3">
        {q && <input type="hidden" name="q" value={q} />}
        <label className="flex items-center gap-2 text-sm"><span className="text-slate-500">Saralash:</span>
          <select name="sort" defaultValue={sort} className="input !w-auto !py-2">
            <option value="yangi">Yangilari</option><option value="ommabop">Ommabop</option><option value="arzon">Arzonroq</option><option value="qimmat">Qimmatroq</option><option value="chegirma">Chegirma bo‘yicha</option>
          </select></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="mavjud" value="1" defaultChecked={inStock} className="h-4 w-4 accent-brand-600" />Faqat mavjud</label>
        {!query.discounted && <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="chegirma" value="1" defaultChecked={one(sp.chegirma) === "1"} className="h-4 w-4 accent-brand-600" />Chegirmadagilar</label>}
        <button className="btn-primary !py-2">Qo‘llash</button>
        <span className="ml-auto text-sm text-slate-500">{total} ta mahsulot</span>
      </form>

      {items.length === 0 ? (
        <EmptyState title="Mahsulot topilmadi" text={emptyText ?? "Filtrlarni o‘zgartirib ko‘ring yoki boshqa so‘z bilan qidiring."} href="/mahsulotlar" cta="Barcha mahsulotlar" />
      ) : (
        <ProductGrid items={items} />
      )}

      {pages > 1 && (
        <nav className="mt-8 flex flex-wrap justify-center gap-2" aria-label="Sahifalar">
          {Array.from({ length: pages }, (_, i) => i + 1).slice(Math.max(0, page - 4), page + 3).map((p) => (
            <Link key={p} href={href(p)} className={`grid h-10 min-w-10 place-items-center rounded-xl px-3 text-sm font-semibold ${p === page ? "bg-brand-600 text-white" : "bg-white ring-1 ring-slate-200 hover:bg-brand-50"}`}>{p}</Link>
          ))}
        </nav>
      )}
    </>
  );
}
