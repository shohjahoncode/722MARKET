import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { publicClient } from "@/lib/supabase";
import { getProducts } from "@/lib/catalog";
import type { Product } from "@/lib/types";
import { finalPrice, money, num } from "@/lib/format";
import { ProductImage, QtyStepper } from "@/components/ProductCard";
import { Section } from "@/components/Section";

async function load(slug: string) {
  const { data } = await publicClient().from("products").select("*, categories(name,slug)").eq("slug", slug).maybeSingle();
  return data as (Product & { categories: { name: string; slug: string } | null }) | null;
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await load(params.slug);
  return { title: p?.name ?? "Mahsulot", description: p?.description?.slice(0, 150) };
}

export default async function Page({ params }: { params: { slug: string } }) {
  const p = await load(params.slug);
  if (!p) notFound();
  const fp = finalPrice(p.price, p.discount_percent);
  const stock = Number(p.stock);
  const related = p.category_id ? (await getProducts({ categoryIds: [p.category_id], limit: 6 })).items.filter((x) => x.id !== p.id).slice(0, 5) : [];

  return (
    <>
      <div className="container-x py-8">
        <nav className="mb-4 text-xs text-slate-500" aria-label="Yo‘l">
          <Link href="/" className="hover:text-brand-600">Bosh sahifa</Link>
          {p.categories && <> / <Link href={`/kategoriya/${p.categories.slug}`} className="hover:text-brand-600">{p.categories.name}</Link></>} / <span className="text-navy">{p.name}</span>
        </nav>
        <div className="grid gap-8 md:grid-cols-2">
          <div className="relative aspect-square overflow-hidden rounded-3xl bg-surface ring-1 ring-slate-100">
            <ProductImage src={p.image_url} alt={p.name} />
            {p.discount_percent > 0 && <span className="absolute left-4 top-4 rounded-xl bg-accent-500 px-3 py-1.5 text-sm font-bold text-white shadow">−{p.discount_percent}%</span>}
          </div>
          <div>
            <h1 className="text-2xl font-extrabold sm:text-3xl">{p.name}</h1>
            <p className="mt-2 text-sm text-slate-500">{p.weight ?? `1 ${p.unit}`}</p>
            <div className="mt-5 flex items-baseline gap-3">
              <span className={`text-3xl font-extrabold ${p.discount_percent > 0 ? "text-accent-600" : ""}`}>{money(fp)}</span>
              {p.discount_percent > 0 && <span className="text-lg text-slate-400 line-through">{money(p.price)}</span>}
              <span className="text-sm text-slate-500">/ {p.unit}</span>
            </div>
            <p className={`mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold ${stock > 0 ? "bg-emerald-50 text-emerald-700" : "bg-accent-50 text-accent-700"}`}>
              <span className={`h-2 w-2 rounded-full ${stock > 0 ? "bg-emerald-500" : "bg-accent-500"}`} />{stock > 0 ? `Mavjud (${num(stock)} ${p.unit})` : "Omborda yo‘q"}
            </p>
            <div className="mt-6 max-w-xs"><QtyStepper product={p} /></div>
            {p.description && <div className="mt-8"><h2 className="mb-2 font-bold">Tavsif</h2><p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">{p.description}</p></div>}
          </div>
        </div>
      </div>
      <Section title="O‘xshash mahsulotlar" products={related} />
    </>
  );
}
