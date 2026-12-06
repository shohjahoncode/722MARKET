import type { Metadata } from "next";
import { CatalogView, type SP } from "@/components/CatalogView";

export const metadata: Metadata = { title: "Mahsulotlar" };

export default function Page({ searchParams }: { searchParams: SP }) {
  const q = typeof searchParams.q === "string" ? searchParams.q : "";
  return (
    <div className="container-x py-8">
      <h1 className="mb-5 text-2xl font-extrabold sm:text-3xl">{q ? `“${q}” bo‘yicha natijalar` : "Barcha mahsulotlar"}</h1>
      <CatalogView base="/mahsulotlar" sp={searchParams} query={{}} />
    </div>
  );
}
