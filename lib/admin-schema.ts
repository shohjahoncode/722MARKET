// Admin jadvallarining yagona tavsifi: UI (forma/jadval) ham, server (ruxsat etilgan ustunlar) ham shundan foydalanadi.
export type FieldType = "text" | "textarea" | "number" | "checkbox" | "date" | "select" | "image" | "ref";

export type Field = {
  key: string; label: string; type: FieldType; required?: boolean; options?: { value: string; label: string }[];
  ref?: string; refLabel?: string; hint?: string; table?: boolean; // table: jadvalda ko‘rsatiladimi
};

export type TableDef = { title: string; singular: string; order: string; asc?: boolean; slugFrom?: string; fields: Field[] };

const t = (key: string, label: string, extra: Partial<Field> = {}): Field => ({ key, label, type: "text", table: true, ...extra });
const n = (key: string, label: string, extra: Partial<Field> = {}): Field => ({ key, label, type: "number", table: true, ...extra });
const b = (key: string, label: string, extra: Partial<Field> = {}): Field => ({ key, label, type: "checkbox", table: true, ...extra });

export const TABLES: Record<string, TableDef> = {
  products: {
    title: "Mahsulotlar", singular: "Mahsulot", order: "created_at", slugFrom: "name",
    fields: [
      { key: "image_url", label: "Rasm", type: "image", table: true },
      t("name", "Nomi", { required: true }),
      { key: "category_id", label: "Kategoriya", type: "ref", ref: "categories", refLabel: "name", table: true },
      { key: "description", label: "Tavsif", type: "textarea" },
      n("price", "Narxi (so‘m)", { required: true }),
      n("discount_percent", "Chegirma (%)"),
      n("cost_price", "Tannarx (so‘m)", { hint: "Foyda hisobi uchun" }),
      t("unit", "Sotish birligi", { required: true, hint: "dona, kg, litr, paket ..." }),
      { key: "weight", label: "Hajm / og‘irlik", type: "text", hint: "Masalan: 1 L, 500 g", table: true },
      n("stock", "Ombordagi qoldiq", { required: true }),
      n("low_stock_threshold", "Kam qoldiq chegarasi", { table: false }),
      { key: "supplier_id", label: "Ta’minotchi", type: "ref", ref: "suppliers", refLabel: "name" },
      b("is_popular", "Ommabop"),
      b("is_recommended", "Tavsiya etiladi"),
      b("is_active", "Saytda ko‘rinsin"),
    ],
  },
  categories: {
    title: "Kategoriyalar", singular: "Kategoriya", order: "sort_order", asc: true, slugFrom: "name",
    fields: [
      { key: "image_url", label: "Rasm", type: "image", table: true },
      t("name", "Nomi", { required: true }),
      { key: "parent_id", label: "Asosiy kategoriya", type: "ref", ref: "categories", refLabel: "name", hint: "Ichki kategoriya uchun" },
      n("sort_order", "Tartib raqami"),
      b("is_active", "Saytda ko‘rinsin"),
    ],
  },
  promotions: {
    title: "Aksiyalar va chegirmalar", singular: "Aksiya", order: "sort_order", asc: true,
    fields: [
      { key: "image_url", label: "Banner rasmi", type: "image", table: true },
      t("title", "Sarlavha", { required: true }),
      { key: "description", label: "Qisqa matn", type: "textarea" },
      t("link", "Havola", { hint: "Masalan: /chegirmalar yoki /kategoriya/mevalar", table: false }),
      n("discount_percent", "Chegirma (%)"),
      { key: "starts_at", label: "Boshlanishi", type: "date" },
      { key: "ends_at", label: "Tugashi", type: "date", table: true },
      n("sort_order", "Tartib", { table: false }),
      b("is_active", "Faol"),
    ],
  },
  suppliers: {
    title: "Ta’minotchilar", singular: "Ta’minotchi", order: "created_at",
    fields: [t("name", "Nomi", { required: true }), t("phone", "Telefon"), t("address", "Manzil"), { key: "note", label: "Izoh", type: "textarea" }],
  },
  staff: {
    title: "Xodimlar", singular: "Xodim", order: "created_at",
    fields: [t("full_name", "Ism familiya", { required: true }), t("phone", "Telefon"), t("position", "Lavozim"), n("salary", "Oylik (so‘m)"), b("is_active", "Ishlayapti")],
  },
  expenses: {
    title: "Xarajatlar", singular: "Xarajat", order: "spent_at",
    fields: [
      t("title", "Nomi", { required: true }),
      { key: "category", label: "Turi", type: "select", table: true, options: ["Ijara", "Oylik maosh", "Kommunal", "Transport", "Reklama", "Ta’mirlash", "Boshqa"].map((v) => ({ value: v, label: v })) },
      n("amount", "Summa (so‘m)", { required: true }),
      { key: "spent_at", label: "Sana", type: "date", required: true, table: true },
      { key: "note", label: "Izoh", type: "textarea" },
    ],
  },
  reviews: {
    title: "Mijozlar fikrlari", singular: "Fikr", order: "created_at",
    fields: [t("author", "Muallif", { required: true }), n("rating", "Baho (1-5)", { required: true }), { key: "comment", label: "Fikr", type: "textarea", required: true, table: true }, b("is_approved", "Saytda ko‘rinsin")],
  },
  delivery_zones: {
    title: "Yetkazib berish hududlari", singular: "Hudud", order: "created_at",
    fields: [t("name", "Hudud nomi", { required: true }), n("fee", "Yetkazib berish narxi"), n("min_order", "Minimal buyurtma"), t("eta", "Vaqt (masalan: 45–60 daqiqa)"), b("is_active", "Faol")],
  },
};

/** Sozlamalar (settings jadvali) — kalit bo‘yicha guruhlangan. */
export const SETTING_GROUPS: Record<string, { title: string; keys: { key: string; label: string; multiline?: boolean; hint?: string }[] }> = {
  general: {
    title: "Do‘kon sozlamalari",
    keys: [
      { key: "store_name", label: "Do‘kon nomi" },
      { key: "phone", label: "Telefon raqami" },
      { key: "address", label: "Manzil" },
      { key: "work_hours", label: "Ish vaqti" },
      { key: "instagram", label: "Instagram havolasi" },
      { key: "delivery_fee", label: "Yetkazib berish narxi (so‘m)" },
      { key: "free_delivery_from", label: "Bepul yetkazib berish chegarasi (so‘m)", hint: "0 = doim pullik" },
      { key: "payment_methods", label: "To‘lov usullari", multiline: true, hint: "Har bir qatorga bittadan: Naqd pul, Bank kartasi, ..." },
    ],
  },
  content: {
    title: "Sayt matnlari",
    keys: [
      { key: "hero_title", label: "Bosh sahifa sarlavhasi" },
      { key: "hero_subtitle", label: "Bosh sahifa qisqa matni", multiline: true },
      { key: "delivery_info", label: "Yetkazib berish haqida", multiline: true },
      { key: "about", label: "Do‘kon haqida (footer)", multiline: true },
    ],
  },
};
export const ALL_SETTING_KEYS = Object.values(SETTING_GROUPS).flatMap((g) => g.keys.map((k) => k.key));
