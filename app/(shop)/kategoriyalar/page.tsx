import type { Metadata } from "next";
import { getCategories } from "@/lib/catalog";
import { CategoryTiles } from "@/components/Section";
import { EmptyState } from "@/components/ProductCard";

export const metadata: Metadata = { title: "Kategoriyalar" };

export default async function Page() {
  const cats = (await getCategories()).filter((c) => !c.parent_id);
  return (
    <div className="container-x py-8">
      <h1 className="mb-6 text-2xl font-extrabold sm:text-3xl">Barcha kategoriyalar</h1>
      {cats.length ? <CategoryTiles categories={cats} /> : <EmptyState title="Kategoriyalar hali qo‘shilmagan" />}
    </div>
  );
}
