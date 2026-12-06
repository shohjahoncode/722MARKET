import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CatalogView, type SP } from "@/components/CatalogView";
import { getCategories } from "@/lib/catalog";

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const c = (await getCategories()).find((x) => x.slug === params.slug);
  return { title: c?.name ?? "Kategoriya" };
}

export default async function Page({ params, searchParams }: { params: { slug: string }; searchParams: SP }) {
  const all = await getCategories();
  const cat = all.find((c) => c.slug === params.slug);
  if (!cat) notFound();
  const children = all.filter((c) => c.parent_id === cat.id);
  const ids = [cat.id, ...children.map((c) => c.id)];
  return (
    <div className="container-x py-8">
      <nav className="mb-3 text-xs text-slate-500" aria-label="Yo‘l"><Link href="/" className="hover:text-brand-600">Bosh sahifa</Link> / <Link href="/kategoriyalar" className="hover:text-brand-600">Kategoriyalar</Link> / <span className="text-navy">{cat.name}</span></nav>
      <h1 className="mb-5 text-2xl font-extrabold sm:text-3xl">{cat.name}</h1>
      {children.length > 0 && (
        <div className="no-scrollbar mb-5 flex gap-2 overflow-x-auto">
          {children.map((c) => <Link key={c.id} href={`/kategoriya/${c.slug}`} className="shrink-0 rounded-full bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-100">{c.name}</Link>)}
        </div>
      )}
      <CatalogView base={`/kategoriya/${cat.slug}`} sp={searchParams} query={{ categoryIds: ids }} emptyText="Bu kategoriyada hozircha mahsulot yo‘q." />
    </div>
  );
}
