import Link from "next/link";
import type { Category, Product } from "@/lib/types";
import { ProductGrid } from "./ProductCard";
import { LogoMark } from "./Logo";

export function Section({ title, href, accent, products }: { title: string; href?: string; accent?: "red"; products: Product[] }) {
  if (!products.length) return null;
  return (
    <section className="container-x mt-12 animate-fadeUp">
      <div className="mb-5 flex items-end justify-between">
        <h2 className="flex items-center gap-3 text-xl font-extrabold sm:text-2xl">
          <span className={`h-7 w-1.5 rounded-full ${accent === "red" ? "bg-accent-500" : "bg-brand-600"}`} />{title}
        </h2>
        {href && <Link href={href} className="text-sm font-semibold text-brand-600 hover:underline">Barchasi →</Link>}
      </div>
      <ProductGrid items={products} />
    </section>
  );
}

export function CategoryTiles({ categories }: { categories: Category[] }) {
  return (
    <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
      {categories.map((c) => (
        <Link key={c.id} href={`/kategoriya/${c.slug}`} className="group flex flex-col items-center gap-2 rounded-2xl bg-white p-3 text-center ring-1 ring-slate-100 transition hover:-translate-y-0.5 hover:shadow-lift hover:ring-brand-200">
          <span className="grid h-16 w-16 place-items-center overflow-hidden rounded-full bg-brand-50 ring-2 ring-white transition group-hover:ring-brand-200 sm:h-20 sm:w-20">
            {c.image_url
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={c.image_url} alt={c.name} loading="lazy" className="h-full w-full object-cover" />
              : <LogoMark size={40} className="opacity-40" />}
          </span>
          <span className="line-clamp-2 text-xs font-semibold leading-tight sm:text-[13px]">{c.name}</span>
        </Link>
      ))}
    </div>
  );
}
