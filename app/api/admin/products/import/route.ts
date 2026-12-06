
import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { serviceClient } from "@/lib/supabase";
import { TABLES } from "@/lib/admin-schema";
import { slugify } from "@/lib/format";

export const dynamic = "force-dynamic";

type ImportProduct = Record<string, unknown>;

function getValue(p: ImportProduct, ...keys: string[]) {
  for (const key of keys) {
    const value = p[key];
    if (value !== undefined && value !== null && value !== "") {
      return value;
    }
  }
  return undefined;
}

function normalizeName(value: unknown) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[‘’`]/g, "'")
    .replace(/\s+/g, " ");
}

function numberValue(v: unknown, label: string, required = false) {
  if (v === "" || v === null || v === undefined) {
    if (required) throw new Error(`${label} majburiy`);
    return 0;
  }

  const cleaned = String(v).trim().replace(/\s/g, "").replace(/,/g, "");
  const n = Number(cleaned);

  if (!Number.isFinite(n) || n < 0) {
    throw new Error(`${label} noto‘g‘ri son`);
  }

  return n;
}

function boolValue(v: unknown, fallback: boolean) {
  if (v === undefined || v === null || v === "") return fallback;
  if (typeof v === "boolean") return v;

  return ["ha", "true", "1", "yes"].includes(
    String(v).trim().toLowerCase()
  );
}

export async function POST(req: Request) {
  const g = await guard(req);
  if (g instanceof NextResponse) return g;

  try {
    const body = await req.json();
    const products = body.products;

    if (!Array.isArray(products) || products.length === 0) {
      throw new Error("Excel faylda mahsulotlar topilmadi");
    }

    if (products.length > 1000) {
      throw new Error("Bir martada ko‘pi bilan 1000 ta mahsulot yuklash mumkin");
    }

    const db = serviceClient();

    // Kategoriyalarni olish
    const { data: categoryData, error: categoryError } = await db
      .from("categories")
      .select("id,name");

    if (categoryError) {
      throw new Error(`Kategoriyalar: ${categoryError.message}`);
    }

    const categoryMap = new Map<string, string>(
      (categoryData ?? []).map((x) => [
        normalizeName(x.name),
        x.id,
      ])
    );

    const categoryNames = new Map<string, string>();

    for (const p of products as ImportProduct[]) {
      const name = String(
        getValue(p, "category", "Kategoriya") ?? ""
      ).trim();

      if (name) categoryNames.set(normalizeName(name), name);
    }

    let createdCategories = 0;

    for (const [key, name] of categoryNames) {
      if (categoryMap.has(key)) continue;

      const { data, error } = await db
        .from("categories")
        .insert({
          name,
          slug: slugify(name) || `category-${Date.now()}`,
          is_active: true,
        })
        .select("id,name")
        .single();

      if (error) {
        const { data: refreshed } = await db
          .from("categories")
          .select("id,name");

        const existing = (refreshed ?? []).find(
          (x) => normalizeName(x.name) === key
        );

        if (!existing) {
          throw new Error(`Kategoriya yaratilmadi: ${name}. ${error.message}`);
        }

        categoryMap.set(key, existing.id);
      } else if (data) {
        categoryMap.set(key, data.id);
        createdCategories++;
      }
    }

    // Ta'minotchilar faqat Excelda ta'minotchi nomi bo'lsa olinadi
    const hasSuppliers = (products as ImportProduct[]).some((p) =>
      String(
        getValue(p, "supplier", "Ta'minotchi", "Ta’minotchi") ?? ""
      ).trim()
    );

    const supplierMap = new Map<string, string>();

    if (hasSuppliers) {
      const { data: supplierData, error: supplierError } = await db
        .from("suppliers")
        .select("id,name");

      if (supplierError) {
        throw new Error(`Ta'minotchilarni olishda xato: ${supplierError.message}`);
      }

      for (const x of supplierData ?? []) {
        supplierMap.set(normalizeName(x.name), x.id);
      }
    }

    // Bazadagi mavjud mahsulotlar
    const { data: existingProducts, error: existingError } = await db
      .from("products")
      .select("id,name,slug");

    if (existingError) {
      throw new Error(`Mahsulotlarni tekshirishda xato: ${existingError.message}`);
    }

    const existingMap = new Map<string, { id: string; slug: string | null }>();

    for (const item of existingProducts ?? []) {
      const key = normalizeName(item.name);

      if (!existingMap.has(key)) {
        existingMap.set(key, {
          id: item.id,
          slug: item.slug,
        });
      }
    }

    const fields = TABLES.products.fields;
    const insertRows: Record<string, unknown>[] = [];
    const updateRows: {
      id: string;
      row: Record<string, unknown>;
    }[] = [];

    const errors: { row: number; error: string }[] = [];
    const seen = new Set<string>();

    for (let i = 0; i < products.length; i++) {
      try {
        const p = products[i] as ImportProduct;

        if (!p || typeof p !== "object") {
          throw new Error("Qator ma'lumoti noto'g'ri");
        }

        const name = String(
          getValue(p, "name", "Nomi") ?? ""
        ).trim();

        if (!name) throw new Error("Mahsulot nomi kiritilmagan");

        const key = normalizeName(name);

        if (seen.has(key)) continue;
        seen.add(key);

        const price = numberValue(
          getValue(p, "price", "Narxi"),
          "Narxi",
          true
        );

        const stock = numberValue(
          getValue(p, "stock", "Ombordagi qoldiq"),
          "Ombordagi qoldiq",
          true
        );

        const unit = String(
          getValue(p, "unit", "Sotish birligi") ?? ""
        ).trim();

        if (!unit) throw new Error("Sotish birligi kiritilmagan");

        const categoryName = String(
          getValue(p, "category", "Kategoriya") ?? ""
        ).trim();

        const supplierName = String(
          getValue(p, "supplier", "Ta'minotchi", "Ta’minotchi") ?? ""
        ).trim();

        const categoryId = categoryName
          ? categoryMap.get(normalizeName(categoryName))
          : null;

        const supplierId = supplierName
          ? supplierMap.get(normalizeName(supplierName))
          : null;

        if (categoryName && !categoryId) {
          throw new Error(`Kategoriya topilmadi: ${categoryName}`);
        }

        if (supplierName && !supplierId) {
          throw new Error(`Ta'minotchi topilmadi: ${supplierName}`);
        }

        const imageUrl = String(
          getValue(
            p,
            "image_url",
            "Rasm manzili",
            "Rasm",
            "Rasm URL"
          ) ?? ""
        ).trim();

        if (
          imageUrl &&
          !/^https?:\/\//i.test(imageUrl) &&
          !imageUrl.startsWith("/")
        ) {
          throw new Error("Rasm manzili noto'g'ri");
        }

        const raw: Record<string, unknown> = {
          name,
          category_id: categoryId,
          description: getValue(p, "description", "Tavsif"),
          price,
          discount_percent: numberValue(
            getValue(p, "discount_percent", "Chegirma"),
            "Chegirma"
          ),
          cost_price: numberValue(
            getValue(p, "cost_price", "Tannarx"),
            "Tannarx"
          ),
          unit,
          weight: getValue(p, "weight", "Og'irligi"),
          stock,
          low_stock_threshold: numberValue(
            getValue(p, "low_stock_threshold", "Kam qoldiq chegarasi"),
            "Kam qoldiq chegarasi"
          ),
          supplier_id: supplierId,
          is_popular: boolValue(
            getValue(p, "is_popular", "Mashhur"),
            false
          ),
          is_recommended: boolValue(
            getValue(p, "is_recommended", "Tavsiya etiladi"),
            false
          ),
          is_active: boolValue(
            getValue(p, "is_active", "Faol"),
            true
          ),
          image_url: imageUrl || null,
        };

        const row: Record<string, unknown> = {};

        for (const f of fields) {
          if (f.key in raw) {
            let value = raw[f.key];

            if (["description", "weight"].includes(f.key)) {
              value = value ? String(value).trim().slice(0, 4000) : null;
            }

            if (
              f.key === "discount_percent" &&
              Number(value) > 100
            ) {
              throw new Error("Chegirma 100 foizdan oshmasligi kerak");
            }

            row[f.key] = value;
          }
        }

        row.image_url = imageUrl || null;

        const existing = existingMap.get(key);

        if (existing) {
          updateRows.push({
            id: existing.id,
            row,
          });
        } else {
          row.slug = `${slugify(name) || "item"}-${Date.now()}-${i}`;
          insertRows.push(row);
        }
      } catch (e) {
        errors.push({
          row: i + 2,
          error: e instanceof Error ? e.message : "Noma'lum xato",
        });
      }
    }

    if (errors.length) {
      return NextResponse.json(
        {
          error: "Excel faylda xatolar bor. Mahsulotlar saqlanmadi.",
          errors,
        },
        { status: 400 }
      );
    }

    let updated = 0;

    for (const item of updateRows) {
      const { error } = await db
        .from("products")
        .update(item.row)
        .eq("id", item.id);

      if (error) {
        throw new Error(`Mahsulot yangilanmadi: ${error.message}`);
      }

      updated++;
    }

    let imported = 0;

    if (insertRows.length) {
      const { data, error } = await db
        .from("products")
        .insert(insertRows)
        .select("id");

      if (error) {
        throw new Error(`Mahsulotlarni saqlashda xato: ${error.message}`);
      }

      imported = data?.length ?? 0;
    }

    return NextResponse.json({
      ok: true,
      imported,
      updated,
      total: imported + updated,
      createdCategories,
      message: `${imported} ta yangi mahsulot qo'shildi, ${updated} ta mahsulot yangilandi.`,
    });
  } catch (e) {
    return NextResponse.json(
      {
        error: e instanceof Error ? e.message : "Import amalga oshmadi",
      },
      { status: 400 }
    );
  }
}
