export type Category = {
  id: string; slug: string; name: string; image_url: string | null;
  parent_id: string | null; sort_order: number; is_active: boolean;
};

export type Product = {
  id: string; slug: string; category_id: string | null; name: string;
  description: string | null; image_url: string | null; unit: string; weight: string | null;
  price: number; discount_percent: number; stock: number; low_stock_threshold: number;
  is_active: boolean; is_popular: boolean; is_recommended: boolean; sold_count: number; created_at: string;
};

export type Promotion = {
  id: string; title: string; description: string | null; image_url: string | null;
  link: string | null; discount_percent: number; sort_order: number;
};

export type Settings = Record<string, string>;

export type CartLine = {
  id: string; slug: string; name: string; unit: string; weight: string | null;
  price: number; image_url: string | null; qty: number; max: number;
};
