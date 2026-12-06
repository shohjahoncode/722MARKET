export const money = (n: number | string | null | undefined) =>
  Math.round(Number(n ?? 0)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " so‘m";

export const num = (n: number | string) => {
  const v = Number(n);
  return Number.isInteger(v) ? String(v) : v.toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
};

/** Bazadagi create_order funksiyasi bilan bir xil formula. */
export const finalPrice = (price: number, discount: number) =>
  Math.round((Number(price) * (100 - (Number(discount) || 0))) / 100);

export const ORDER_STATUSES = ["new", "accepted", "preparing", "delivering", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  new: "Yangi buyurtma",
  accepted: "Qabul qilindi",
  preparing: "Tayyorlanmoqda",
  delivering: "Yetkazilmoqda",
  delivered: "Yetkazib berildi",
  cancelled: "Bekor qilindi",
};

export const STATUS_COLOR: Record<OrderStatus, string> = {
  new: "bg-brand-50 text-brand-700 ring-brand-200",
  accepted: "bg-sky-50 text-sky-700 ring-sky-200",
  preparing: "bg-amber-50 text-amber-700 ring-amber-200",
  delivering: "bg-violet-50 text-violet-700 ring-violet-200",
  delivered: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  cancelled: "bg-accent-50 text-accent-700 ring-accent-100",
};

export const dateTime = (s: string) =>
  new Date(s).toLocaleString("uz-UZ", { timeZone: "Asia/Tashkent", dateStyle: "short", timeStyle: "short" });

export function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[ʻʼ‘’`']/g, "")
    .replace(/o‘|oʻ/g, "o")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}
