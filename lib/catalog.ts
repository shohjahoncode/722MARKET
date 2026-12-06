
import { publicClient } from "./supabase";
import type { Category, Product, Promotion, Settings } from "./types";

export async function getSettings(): Promise<Settings> {
  const { data } = await publicClient().from("settings").select("key,value");
  return Object.fromEntries((data ?? []).map((r) => [r.key, r.value]));
}

export async function getCategories(): Promise<Category[]> {
  const { data, error } = await publicClient()
    .from("categories")
    .select("*")
    .order("sort_order")
    .order("name");

  if (error) {
    console.error("Kategoriyalarni olishda xato:", error.message);
    return [];
  }

  return (data ?? []) as Category[];
}

export async function getPromotions(): Promise<Promotion[]> {
  const { data, error } = await publicClient()
    .from("promotions")
    .select("*")
    .order("sort_order");

  if (error) {
    console.error("Aksiyalarni olishda xato:", error.message);
    return [];
  }

  return (data ?? []) as Promotion[];
}

export type ProductQuery = {
  categoryIds?: string[];
  q?: string;
  sort?: string;
  discounted?: boolean;
  inStock?: boolean;
  flag?: "popular" | "recommended";
  limit?: number;
  offset?: number;
};

const clean = (q: string) =>
  q.replace(/[%,()\\]/g, " ").trim().slice(0, 60);

export async function getProducts(
  o: ProductQuery = {}
): Promise<{ items: Product[]; total: number }> {
  let q = publicClient()
    .from("products")
    .select("*", { count: "exact" })
    .eq("is_active", true);

  if (o.categoryIds?.length) {
    q = q.in("category_id", o.categoryIds);
  }

  if (o.q && clean(o.q)) {
    q = q.ilike("name", `%${clean(o.q)}%`);
  }

  if (o.discounted) q = q.gt("discount_percent", 0);
  if (o.inStock) q = q.gt("stock", 0);

  if (o.flag === "popular") {
    q = q.eq("is_popular", true);
  }

  if (o.flag === "recommended") {
    q = q.eq("is_recommended", true);
  }

  switch (o.sort) {
    case "arzon":
      q = q.order("price", { ascending: true });
      break;
    case "qimmat":
      q = q.order("price", { ascending: false });
      break;
    case "chegirma":
      q = q.order("discount_percent", { ascending: false });
      break;
    case "ommabop":
      q = q.order("sold_count", { ascending: false });
      break;
    default:
      q = q.order("created_at", { ascending: false });
  }

  const limit = o.limit ?? 24;
  const offset = o.offset ?? 0;

  const { data, count, error } = await q.range(
    offset,
    offset + limit - 1
  );

  if (error) {
    console.error("Mahsulotlarni olishda xato:", error.message);
    return { items: [], total: 0 };
  }

  return {
    items: (data ?? []) as Product[],
    total: count ?? 0,
  };
}

export const bestSellers = async (limit = 10) =>
  (
    await getProducts({
      sort: "ommabop",
      limit,
      inStock: true,
    })
  ).items.filter((p) => Number(p.sold_count) > 0);
