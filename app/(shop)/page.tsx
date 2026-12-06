
import Link from "next/link";
import {
  bestSellers,
  getCategories,
  getProducts,
  getPromotions,
  getSettings,
} from "@/lib/catalog";
import { HeroSlider } from "@/components/HeroSlider";
import { CategoryTiles, Section } from "@/components/Section";
import { EmptyState } from "@/components/ProductCard";
import { ReviewsBlock } from "@/components/ReviewsBlock";
import { publicClient } from "@/lib/supabase";

export const revalidate = 30;

export default async function HomePage() {
  const [
    settings,
    categories,
    promos,
    popular,
    fresh,
    discounted,
    best,
    recommended,
    rev,
  ] = await Promise.all([
    getSettings(),
    getCategories(),
    getPromotions(),
    getProducts({ flag: "popular", limit: 10 }),
    getProducts({ limit: 10 }),
    getProducts({ discounted: true, sort: "chegirma", limit: 10 }),
    bestSellers(10),
    getProducts({ flag: "recommended", limit: 10 }),

    // Faqat admin tasdiqlagan fikrlarni olish
    publicClient()
      .from("reviews")
      .select("id,author,rating,comment")
      .eq("is_approved", true)
      .order("created_at", { ascending: false })
      .limit(6),
  ]);

  if (rev.error) {
    console.error("REVIEWS FETCH ERROR:", rev.error);
  }

  const top = categories.filter((c) => !c.parent_id);
  const empty = !fresh.total;

  return (
    <>
      <div className="container-x mt-5">
        <HeroSlider
          promos={promos}
          title={settings.hero_title ?? ""}
          subtitle={settings.hero_subtitle ?? ""}
        />
      </div>

      <section className="container-x mt-10">
        <div className="mb-5 flex items-end justify-between">
          <h2 className="flex items-center gap-3 text-xl font-extrabold sm:text-2xl">
            <span className="h-7 w-1.5 rounded-full bg-brand-600" />
            Kategoriyalar
          </h2>
          <Link
            href="/kategoriyalar"
            className="text-sm font-semibold text-brand-600 hover:underline"
          >
            Barchasi →
          </Link>
        </div>
        <CategoryTiles categories={top.slice(0, 16)} />
      </section>

      {empty && (
        <div className="container-x mt-12">
          <EmptyState
            title="Mahsulotlar tez orada qo‘shiladi"
            text="Do‘kon mahsulotlari admin panel orqali kiritiladi."
          />
        </div>
      )}

      <Section
        title="Ommabop mahsulotlar"
        href="/mahsulotlar?sort=ommabop"
        products={popular.items}
      />
      <Section
        title="Chegirmadagi mahsulotlar"
        href="/chegirmalar"
        accent="red"
        products={discounted.items}
      />
      <Section title="Yangi mahsulotlar" href="/mahsulotlar" products={fresh.items} />
      <Section
        title="Eng ko‘p sotilganlar"
        href="/mahsulotlar?sort=ommabop"
        products={best}
      />
      <Section title="Siz uchun tavsiya" products={recommended.items} />

      <section className="container-x mt-14">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              t: "Tez yetkazib berish",
              d: settings.delivery_info,
              c: "from-brand-600 to-brand-700",
            },
            {
              t: "Qulay to‘lov",
              d:
                "Naqd pul yoki bank kartasi orqali to‘lang. To‘lov usullari: " +
                (settings.payment_methods ?? "").split("\n").join(", "),
              c: "from-accent-500 to-accent-600",
            },
            {
              t: "Bog‘laning",
              d: `${settings.phone ?? ""} · ${settings.address ?? ""} · ${settings.work_hours ?? ""}`,
              c: "from-navy to-brand-900",
            },
          ].map((b) => (
            <div
              key={b.t}
              className={`rounded-3xl bg-gradient-to-br ${b.c} p-6 text-white shadow-card`}
            >
              <h3 className="text-lg font-extrabold">{b.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/85">
                {b.d}
              </p>
            </div>
          ))}
        </div>
      </section>

      <ReviewsBlock reviews={rev.data ?? []} />
    </>
  );
}
