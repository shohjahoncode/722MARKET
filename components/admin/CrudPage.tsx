
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { TABLES, type Field } from "@/lib/admin-schema";
import { money } from "@/lib/format";
import * as XLSX from "xlsx";

type Row = Record<string, any>;

type ExcelProduct = {
  name: string;
  category: string;
  description: string;
  price: number | string;
  discount_percent: number | string;
  cost_price: number | string;
  unit: string;
  weight: string;
  stock: number | string;
  low_stock_threshold: number | string;
  supplier: string;
  is_popular: boolean | string;
  is_recommended: boolean | string;
  is_active: boolean | string;
  image_url: string;
};

const EXCEL_HEADERS: Record<string, keyof ExcelProduct> = {
  name: "name",
  nomi: "name",
  "mahsulot nomi": "name",
  category: "category",
  kategoriya: "category",
  description: "description",
  tavsif: "description",
  price: "price",
  narxi: "price",
  "narxi som": "price",
  "discount percent": "discount_percent",
  chegirma: "discount_percent",
  "chegirma foiz": "discount_percent",
  "cost price": "cost_price",
  tannarx: "cost_price",
  "tannarx som": "cost_price",
  unit: "unit",
  "sotish birligi": "unit",
  weight: "weight",
  hajm: "weight",
  "hajm ogirlik": "weight",
  "hajm / ogirlik": "weight",
  stock: "stock",
  "ombordagi qoldiq": "stock",
  "low stock threshold": "low_stock_threshold",
  "kam qoldiq chegarasi": "low_stock_threshold",
  supplier: "supplier",
  taminotchi: "supplier",
  "is popular": "is_popular",
  ommabop: "is_popular",
  "is recommended": "is_recommended",
  "tavsiya etiladi": "is_recommended",
  "is active": "is_active",
  "saytda korinsin": "is_active",
  "image url": "image_url",
  "rasm manzili": "image_url",
  "rasm url": "image_url",
  rasm: "image_url",
};

function normalizeExcelHeader(value: unknown) {
  return String(value ?? "")
    .toLowerCase()
    .trim()
    .replace(/[’'ʻ`]/g, "")
    .replace(/[()%,]/g, "")
    .replace(/\s+/g, " ");
}

const MONEY = new Set([
  "price",
  "cost_price",
  "amount",
  "salary",
  "fee",
  "min_order",
]);

export function ImageUpload({
  value,
  onChange,
}: {
  value: string;
  onChange: (url: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function up(file?: File) {
    if (!file) return;

    setBusy(true);
    setErr("");

    try {
      const fd = new FormData();
      fd.append("file", file);

      const r = await fetch("/api/admin/upload", {
        method: "POST",
        body: fd,
      });

      const j = await r.json().catch(() => ({}));

      if (!r.ok) {
        throw new Error(j.error ?? "Rasm yuklanmadi");
      }

      onChange(j.url);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Server bilan bog‘lanishda xatolik");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-surface ring-1 ring-slate-200">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {value ? (
          <img src={value} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="grid h-full place-items-center text-xs text-slate-400">
            Rasm yo‘q
          </span>
        )}
      </div>

      <div className="space-y-1">
        <label className="btn-ghost cursor-pointer !py-2">
          {busy ? "Yuklanmoqda…" : "Rasm tanlash"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            disabled={busy}
            onChange={(e) => {
              up(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>

        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="ml-2 text-xs text-accent-600 hover:underline"
          >
            O‘chirish
          </button>
        )}

        {err && <p className="text-xs text-accent-600">{err}</p>}

        <p className="text-[11px] text-slate-400">
          JPG, PNG yoki WEBP, 5 MB gacha
        </p>
      </div>
    </div>
  );
}

export function CrudPage({
  table,
  addLabel,
}: {
  table: string;
  addLabel?: string;
}) {
  const def = TABLES[table];

  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [refs, setRefs] = useState<Record<string, Row[]>>({});
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState<Row | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [err, setErr] = useState("");
  const [loadErr, setLoadErr] = useState("");
  const [busy, setBusy] = useState(false);

  const [excelRows, setExcelRows] = useState<ExcelProduct[]>([]);
  const [excelErrors, setExcelErrors] = useState<string[]>([]);
  const [excelBusy, setExcelBusy] = useState(false);
  const [excelFileName, setExcelFileName] = useState("");
  const [excelMessage, setExcelMessage] = useState("");

  // Bir jadvalga bir nechta ref bo‘lsa ham faqat bir marta so‘rov yuboriladi.
  const refTables = useMemo(
    () => [...new Set(def.fields.filter((f) => f.type === "ref" && f.ref).map((f) => f.ref!))],
    [def.fields]
  );

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setLoadErr("");

    try {
      const r = await fetch(`/api/admin/crud/${table}`, {
        signal,
        cache: "no-store",
      });

      const j = await r.json().catch(() => ({}));

      if (!r.ok) {
        throw new Error(j.error ?? "Ma’lumotlarni yuklab bo‘lmadi");
      }

      setRows(Array.isArray(j.rows) ? j.rows : []);
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return;
      setLoadErr(e instanceof Error ? e.message : "Yuklashda xatolik");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [table]);

  useEffect(() => {
    const controller = new AbortController();

    load(controller.signal);

    return () => controller.abort();
  }, [load]);

  // Ref jadvallarini parallel va takroriy so‘rovlarsiz yuklash.
  useEffect(() => {
    if (!refTables.length) {
      setRefs({});
      return;
    }

    const controller = new AbortController();

    async function loadRefs() {
      try {
        const results = await Promise.all(
          refTables.map(async (ref) => {
            const r = await fetch(`/api/admin/crud/${ref}`, {
              signal: controller.signal,
              cache: "no-store",
            });

            const j = await r.json().catch(() => ({}));

            if (!r.ok) {
              throw new Error(j.error ?? `${ref} ma’lumotlarini yuklab bo‘lmadi`);
            }

            return [ref, Array.isArray(j.rows) ? j.rows : []] as const;
          })
        );

        if (!controller.signal.aborted) {
          setRefs(Object.fromEntries(results));
        }
      } catch (e) {
        if (e instanceof Error && e.name !== "AbortError") {
          console.error("Ref yuklash xatosi:", e);
        }
      }
    }

    loadRefs();

    return () => controller.abort();
  }, [refTables]);

  const label = (f: Field, v: any) => {
    if (f.type === "ref") {
      return refs[f.ref!]?.find((r) => r.id === v)?.[f.refLabel!] ?? "—";
    }

    return v;
  };

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();

    if (!s) return rows;

    return rows.filter((r) =>
      def.fields.some(
        (f) =>
          ["text", "textarea"].includes(f.type) &&
          String(r[f.key] ?? "").toLowerCase().includes(s)
      )
    );
  }, [rows, q, def.fields]);

  const blank = () =>
    Object.fromEntries(
      def.fields.map((f) => [
        f.key,
        f.type === "checkbox"
          ? f.key !== "is_popular" && f.key !== "is_recommended"
          : f.type === "number"
            ? 0
            : f.key === "unit"
              ? "dona"
              : "",
      ])
    );

  async function readExcel(file?: File) {
    if (!file) return;

    setExcelRows([]);
    setExcelErrors([]);
    setExcelMessage("");
    setExcelFileName(file.name);

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];

      if (!sheet) throw new Error("Excel varag‘i topilmadi");

      const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
        header: 1,
        defval: "",
        raw: false,
      });

      if (matrix.length < 2) {
        throw new Error("Excel faylda mahsulotlar mavjud emas");
      }

      const headers = matrix[0].map(normalizeExcelHeader);
      const mappedHeaders = headers.map((h) => EXCEL_HEADERS[h]);

      const requiredHeaders = ["name", "price", "unit", "stock"];
      const missing = requiredHeaders.filter(
        (key) => !mappedHeaders.includes(key as keyof ExcelProduct)
      );

      if (missing.length) {
        throw new Error(
          "Majburiy ustunlar kerak: Nomi, Narxi, Sotish birligi, Ombordagi qoldiq"
        );
      }

      const parsed: ExcelProduct[] = [];

      matrix.slice(1).forEach((cells) => {
        if (!cells.some((v) => String(v ?? "").trim())) return;

        const item: Record<string, unknown> = {};

        mappedHeaders.forEach((key, index) => {
          if (key) item[key] = cells[index] ?? "";
        });

        parsed.push({
          name: String(item.name ?? "").trim(),
          category: String(item.category ?? "").trim(),
          description: String(item.description ?? "").trim(),
          price: String(item.price ?? "").trim(),
          discount_percent: String(item.discount_percent ?? "").trim(),
          cost_price: String(item.cost_price ?? "").trim(),
          unit: String(item.unit ?? "").trim(),
          weight: String(item.weight ?? "").trim(),
          stock: String(item.stock ?? "").trim(),
          low_stock_threshold: String(item.low_stock_threshold ?? "").trim(),
          supplier: String(item.supplier ?? "").trim(),
          is_popular: String(item.is_popular ?? "false").trim(),
          is_recommended: String(item.is_recommended ?? "false").trim(),
          is_active:
            item.is_active === "" || item.is_active === undefined
              ? true
              : String(item.is_active).trim(),
          image_url: String(item.image_url ?? "").trim(),
        });
      });

      if (!parsed.length) throw new Error("Yuklash uchun mahsulot topilmadi");
      if (parsed.length > 1000) {
        throw new Error("Bir martada ko‘pi bilan 1000 ta mahsulot yuklang");
      }

      setExcelRows(parsed);
    } catch (e) {
      setExcelMessage(e instanceof Error ? e.message : "Excel faylni o‘qib bo‘lmadi");
    }
  }

  async function importExcel() {
    if (!excelRows.length || excelBusy) return;

    setExcelBusy(true);
    setExcelErrors([]);
    setExcelMessage("");

    try {
      const response = await fetch("/api/admin/products/import", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ products: excelRows }),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        setExcelErrors(
          (result.errors ?? []).map(
            (e: { row: number; error: string }) => `${e.row}-qator: ${e.error}`
          )
        );
        setExcelMessage(result.error ?? "Import amalga oshmadi");
        return;
      }

      setExcelMessage(`${result.imported} ta mahsulot muvaffaqiyatli yuklandi!`);
      setExcelRows([]);
      setExcelFileName("");
      await load();
    } catch {
      setExcelMessage("Server bilan bog‘lanishda xatolik yuz berdi");
    } finally {
      setExcelBusy(false);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!edit || busy) return;

    setBusy(true);
    setErr("");

    try {
      const r = await fetch(`/api/admin/crud/${table}`, {
        method: isNew ? "POST" : "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(edit),
      });

      const j = await r.json().catch(() => ({}));

      if (!r.ok) throw new Error(j.error ?? "Saqlab bo‘lmadi");

      setEdit(null);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Saqlashda xatolik");
    } finally {
      setBusy(false);
    }
  }

  async function del(row: Row) {
    if (!confirm("Rostdan ham o‘chirmoqchimisiz? Bu amalni qaytarib bo‘lmaydi.")) {
      return;
    }

    try {
      const r = await fetch(
        `/api/admin/crud/${table}?id=${encodeURIComponent(String(row.id))}`,
        { method: "DELETE" }
      );

      const j = await r.json().catch(() => ({}));

      if (!r.ok) throw new Error(j.error ?? "O‘chirib bo‘lmadi");

      await load();
    } catch (e) {
      alert(e instanceof Error ? e.message : "O‘chirishda xatolik");
    }
  }

  const cols = def.fields.filter((f) => f.table);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <input
          className="input max-w-xs"
          placeholder="Qidirish…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />

        <span className="text-sm text-slate-500">{shown.length} ta yozuv</span>

        <button
          className="btn-primary ml-auto"
          onClick={() => {
            setIsNew(true);
            setEdit(blank());
            setErr("");
          }}
        >
          + {addLabel ?? `${def.singular} qo‘shish`}
        </button>
      </div>

      {loadErr && (
        <div className="rounded-xl bg-accent-50 p-3 text-sm text-accent-700">
          {loadErr}
          <button
            type="button"
            className="ml-3 font-semibold underline"
            onClick={() => load()}
          >
            Qayta urinish
          </button>
        </div>
      )}

      {table === "products" && (
        <div className="card space-y-4 p-4">
          <div>
            <h3 className="text-lg font-bold">Excel orqali mahsulot yuklash</h3>
            <p className="text-sm text-slate-500">
              .xlsx, .xls yoki .csv fayl tanlang. Bir martada 1000 tagacha mahsulot.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="btn-ghost cursor-pointer">
              Excel fayl tanlash
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => {
                  readExcel(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>

            {excelFileName && (
              <span className="text-sm text-slate-600">{excelFileName}</span>
            )}
          </div>

          {excelMessage && (
            <p className="rounded-xl bg-surface p-3 text-sm">{excelMessage}</p>
          )}

          {excelRows.length > 0 && (
            <>
              <div className="overflow-x-auto">
                <p className="mb-2 text-sm font-semibold">
                  Tekshirish: {excelRows.length} ta mahsulot topildi. Dastlabki 5 tasi:
                </p>

                <table className="w-full min-w-[500px] text-sm">
                  <thead>
                    <tr className="border-b text-left">
                      <th className="p-2">Nomi</th>
                      <th className="p-2">Kategoriya</th>
                      <th className="p-2">Narxi</th>
                      <th className="p-2">Birligi</th>
                      <th className="p-2">Qoldiq</th>
                    </tr>
                  </thead>
                  <tbody>
                    {excelRows.slice(0, 5).map((p, i) => (
                      <tr key={i} className="border-b">
                        <td className="p-2">{p.name || "—"}</td>
                        <td className="p-2">{p.category || "—"}</td>
                        <td className="p-2">{p.price || "—"}</td>
                        <td className="p-2">{p.unit || "—"}</td>
                        <td className="p-2">{p.stock || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <button
                type="button"
                className="btn-primary"
                disabled={excelBusy}
                onClick={importExcel}
              >
                {excelBusy ? "Yuklanmoqda..." : `${excelRows.length} ta mahsulotni yuklash`}
              </button>
            </>
          )}

          {excelErrors.length > 0 && (
            <div className="rounded-xl bg-accent-50 p-3 text-sm text-accent-700">
              <p className="mb-2 font-bold">Xatolar:</p>
              {excelErrors.map((error, i) => <p key={i}>{error}</p>)}
            </div>
          )}
        </div>
      )}

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-surface text-xs uppercase tracking-wide text-slate-500">
            <tr>
              {cols.map((c) => (
                <th key={c.key} className="px-4 py-3 font-semibold">{c.label}</th>
              ))}
              <th className="px-4 py-3" />
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {loading && (
              Array.from({ length: 4 }).map((_, i) => (
                <tr key={i}>
                  <td colSpan={cols.length + 1} className="p-3">
                    <div className="skeleton h-8 w-full" />
                  </td>
                </tr>
              ))
            )}

            {!loading && shown.length === 0 && (
              <tr>
                <td colSpan={cols.length + 1} className="px-4 py-12 text-center text-slate-500">
                  Ma’lumot yo‘q. “+ Qo‘shish” tugmasini bosing.
                </td>
              </tr>
            )}

            {shown.map((r) => (
              <tr key={r.id} className="hover:bg-brand-50/40">
                {cols.map((f) => (
                  <td key={f.key} className="max-w-[260px] px-4 py-3 align-middle">
                    {f.type === "image" ? (
                      <div className="h-12 w-12 overflow-hidden rounded-lg bg-surface ring-1 ring-slate-200">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {r[f.key] ? <img src={r[f.key]} alt="" className="h-full w-full object-cover" /> : null}
                      </div>
                    ) : f.type === "checkbox" ? (
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${r[f.key] ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                        {r[f.key] ? "Ha" : "Yo‘q"}
                      </span>
                    ) : MONEY.has(f.key) ? (
                      <span className="font-semibold">{money(r[f.key])}</span>
                    ) : (
                      <span className="line-clamp-2">{String(label(f, r[f.key]) ?? "—")}</span>
                    )}
                  </td>
                ))}

                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <button
                    className="mr-2 text-sm font-semibold text-brand-600 hover:underline"
                    onClick={() => {
                      setIsNew(false);
                      setEdit({ ...r });
                      setErr("");
                    }}
                  >
                    Tahrirlash
                  </button>

                  <button
                    className="text-sm font-semibold text-accent-600 hover:underline"
                    onClick={() => del(r)}
                  >
                    O‘chirish
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {edit && (
        <div
          className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-navy/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form onSubmit={save} className="my-8 w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-extrabold">
                {isNew ? `${def.singular} qo‘shish` : `${def.singular}ni tahrirlash`}
              </h2>

              <button
                type="button"
                onClick={() => setEdit(null)}
                className="text-slate-400 hover:text-navy"
                aria-label="Yopish"
              >
                ✕
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {def.fields.map((f) => {
                const v = edit[f.key] ?? "";
                const set = (x: any) => setEdit((current) => current ? { ...current, [f.key]: x } : current);
                const wide = ["textarea", "image"].includes(f.type);

                return (
                  <div key={f.key} className={wide ? "sm:col-span-2" : ""}>
                    {f.type !== "checkbox" && (
                      <label className="label">
                        {f.label}
                        {f.required && <span className="text-accent-500"> *</span>}
                      </label>
                    )}

                    {f.type === "textarea" ? (
                      <textarea className="input min-h-24" value={v} onChange={(e) => set(e.target.value)} />
                    ) : f.type === "image" ? (
                      <ImageUpload value={v} onChange={set} />
                    ) : f.type === "checkbox" ? (
                      <label className="flex items-center gap-2 pt-6 text-sm font-medium">
                        <input
                          type="checkbox"
                          className="h-4 w-4 accent-brand-600"
                          checked={!!edit[f.key]}
                          onChange={(e) => set(e.target.checked)}
                        />
                        {f.label}
                      </label>
                    ) : f.type === "select" ? (
                      <select className="input" value={v} onChange={(e) => set(e.target.value)}>
                        <option value="">—</option>
                        {f.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                    ) : f.type === "ref" ? (
                      <select className="input" value={v} onChange={(e) => set(e.target.value)}>
                        <option value="">—</option>
                        {(refs[f.ref!] ?? [])
                          .filter((r) => !(f.ref === table && r.id === edit.id))
                          .map((r) => <option key={r.id} value={r.id}>{r[f.refLabel!]}</option>)}
                      </select>
                    ) : (
                      <input
                        className="input"
                        type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"}
                        min={f.type === "number" ? 0 : undefined}
                        step={f.type === "number" ? "any" : undefined}
                        required={f.required}
                        value={v}
                        onChange={(e) => set(e.target.value)}
                      />
                    )}

                    {f.hint && <p className="mt-1 text-xs text-slate-400">{f.hint}</p>}
                  </div>
                );
              })}
            </div>

            {err && (
              <p role="alert" className="mt-4 rounded-xl bg-accent-50 p-3 text-sm text-accent-700">
                {err}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button type="button" className="btn-ghost" onClick={() => setEdit(null)}>
                Bekor qilish
              </button>

              <button className="btn-primary" disabled={busy}>
                {busy ? "Saqlanmoqda…" : "Saqlash"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
