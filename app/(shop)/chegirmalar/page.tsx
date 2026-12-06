import type { Metadata } from "next";
import { CatalogView, type SP } from "@/components/CatalogView";
import { getPromotions } from "@/lib/catalog";

export const metadata: Metadata = { title: "Chegirmalar" };

export default async function Page({ searchParams }: { searchParams: SP }) {
  const promos = await getPromotions();
  return (
    <div className="container-x py-8">
      <h1 className="mb-2 text-2xl font-extrabold sm:text-3xl">Chegirmalar va aksiyalar</h1>
      <p className="mb-6 text-sm text-slate-500">Eng qulay narxlar — cheklangan vaqt uchun.</p>
      {promos.length > 0 && (
        <div className="mb-8 grid gap-4 md:grid-cols-2">
          {promos.map((p) => (
            <div key={p.id} className="overflow-hidden rounded-2xl bg-gradient-to-br from-accent-500 to-accent-700 text-white shadow-card">
              {p.image_url && /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.image_url} alt={p.title} className="h-40 w-full object-cover" />}
              <div className="p-5"><h2 className="text-lg font-extrabold">{p.title} {p.discount_percent > 0 && <span className="ml-1 rounded bg-white/20 px-2 py-0.5 text-sm">−{p.discount_percent}%</span>}</h2>{p.description && <p className="mt-1 text-sm text-white/90">{p.description}</p>}</div>
            </div>
          ))}
        </div>
      )}
      <CatalogView base="/chegirmalar" sp={searchParams} query={{ discounted: true }} emptyText="Hozircha chegirmadagi mahsulotlar yo‘q." />
    </div>
  );
}
