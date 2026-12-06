"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { money, num } from "@/lib/format";

type P = { id: string; name: string; unit: string; stock: number; low_stock_threshold: number; cost_price: number; image_url: string | null };

export function InventoryManager() {
  const [rows, setRows] = useState<P[]>([]);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [q, setQ] = useState(""); const [lowOnly, setLowOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const r = await fetch("/api/admin/crud/products"); const j = await r.json().catch(() => ({}));
    setRows(j.rows ?? []); setDraft({}); setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function save(p: P) {
    const v = draft[p.id]; if (v === undefined || Number(v) === Number(p.stock)) return;
    const r = await fetch("/api/admin/crud/products", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: p.id, stock: v }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setMsg(j.error ?? "Saqlab bo‘lmadi"); return; }
    setMsg(`“${p.name}” qoldig‘i yangilandi`);
    setRows((rs) => rs.map((x) => (x.id === p.id ? { ...x, stock: Number(j.row.stock) } : x)));
    setDraft((d) => { const n = { ...d }; delete n[p.id]; return n; });
  }

  const shown = useMemo(() => rows.filter((p) => (!q || p.name.toLowerCase().includes(q.toLowerCase())) && (!lowOnly || Number(p.stock) <= Number(p.low_stock_threshold))), [rows, q, lowOnly]);
  const value = rows.reduce((s, p) => s + Number(p.stock) * Number(p.cost_price), 0);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card p-4"><p className="text-xs text-slate-500">Mahsulot turlari</p><p className="text-xl font-extrabold">{rows.length}</p></div>
        <div className="card p-4"><p className="text-xs text-slate-500">Kam qolganlar</p><p className="text-xl font-extrabold text-accent-600">{rows.filter((p) => Number(p.stock) <= Number(p.low_stock_threshold)).length}</p></div>
        <div className="card p-4"><p className="text-xs text-slate-500">Ombor qiymati (tannarxda)</p><p className="text-xl font-extrabold text-brand-700">{money(value)}</p></div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <input className="input max-w-xs" placeholder="Qidirish…" value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} />Faqat kam qolganlar</label>
        {msg && <span role="status" className="text-sm text-emerald-600">{msg}</span>}
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="bg-surface text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Mahsulot</th><th className="px-4 py-3">Qoldiq</th><th className="px-4 py-3">Holat</th><th className="px-4 py-3">Qiymati</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {loading && <tr><td colSpan={4} className="p-4"><div className="skeleton h-8 w-full" /></td></tr>}
            {!loading && shown.length === 0 && <tr><td colSpan={4} className="p-10 text-center text-slate-500">Mahsulot topilmadi</td></tr>}
            {shown.map((p) => {
              const s = Number(p.stock), low = s <= Number(p.low_stock_threshold);
              return (
                <tr key={p.id}>
                  <td className="px-4 py-2.5 font-medium">{p.name}</td>
                  <td className="px-4 py-2.5"><div className="flex items-center gap-2"><input type="number" min={0} step="any" className="input !w-28 !py-1.5" value={draft[p.id] ?? String(s)} onChange={(e) => setDraft({ ...draft, [p.id]: e.target.value })} onBlur={() => save(p)} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()} aria-label={`${p.name} qoldig‘i`} /><span className="text-slate-500">{p.unit}</span></div></td>
                  <td className="px-4 py-2.5"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${s <= 0 ? "bg-accent-50 text-accent-700" : low ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"}`}>{s <= 0 ? "Tugagan" : low ? "Kam qoldi" : "Yetarli"}</span></td>
                  <td className="px-4 py-2.5 text-slate-600">{money(s * Number(p.cost_price))}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-400">Qoldiq buyurtma “Qabul qilindi” holatiga o‘tganda avtomatik kamayadi, bekor qilinsa qaytariladi. Yangi tovar kelganda shu yerda qoldiqni yangilang. Jami: {num(rows.reduce((s, p) => s + Number(p.stock), 0))} birlik.</p>
    </div>
  );
}
