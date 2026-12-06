"use client";
import { useCallback, useEffect, useState } from "react";
import { dateTime, money, num, ORDER_STATUSES, STATUS_COLOR, STATUS_LABEL, type OrderStatus } from "@/lib/format";

type Item = { name: string; unit: string; quantity: number; unit_price: number };
type Order = {
  id: string; order_no: number; customer_name: string; phone: string; address: string; note: string | null; payment_method: string;
  status: OrderStatus; subtotal: number; delivery_fee: number; total: number; created_at: string; telegram_message_id: number | null; order_items: Item[];
};

export function OrdersManager() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    const u = new URLSearchParams(); if (status) u.set("status", status); if (from) u.set("from", from); if (to) u.set("to", to);
    const r = await fetch(`/api/admin/orders?${u}`); const j = await r.json().catch(() => ({}));
    setOrders(j.orders ?? []); setLoading(false);
  }, [status, from, to]);
  useEffect(() => { setLoading(true); load(); }, [load]);
  useEffect(() => { const t = setInterval(load, 30_000); return () => clearInterval(t); }, [load]); // yangi buyurtmalar uchun

  async function change(o: Order, next: OrderStatus) {
    if (next === o.status) return;
    if (next === "cancelled" && !confirm(`#${o.order_no} buyurtmani bekor qilasizmi?`)) return;
    const r = await fetch("/api/admin/orders", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: o.id, status: next }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) setMsg({ ok: false, text: j.error ?? "Holatni o‘zgartirib bo‘lmadi" });
    else setMsg({ ok: true, text: `#${o.order_no}: ${STATUS_LABEL[next]}` + (j.telegram_synced === false && o.telegram_message_id ? " (Telegram xabari yangilanmadi — Bildirishnomalar bo‘limida qarang)" : "") });
    load();
  }

  const shown = orders.filter((o) => !q.trim() || `${o.order_no} ${o.customer_name} ${o.phone}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-end gap-3 p-4">
        <div><label className="label">Holat</label><select className="input" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Barchasi</option>{ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select></div>
        <div><label className="label">Sanadan</label><input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <div><label className="label">Sanagacha</label><input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></div>
        <div className="min-w-48 flex-1"><label className="label">Qidirish</label><input className="input" placeholder="Raqam, ism yoki telefon" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>
      {msg && <p role="status" className={`rounded-xl p-3 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-700" : "bg-accent-50 text-accent-700"}`}>{msg.text}</p>}

      <div className="space-y-3">
        {loading && <div className="skeleton h-24 w-full" />}
        {!loading && shown.length === 0 && <p className="card p-10 text-center text-slate-500">Buyurtmalar topilmadi</p>}
        {shown.map((o) => (
          <div key={o.id} className="card overflow-hidden">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 p-4">
              <button onClick={() => setOpen(open === o.id ? null : o.id)} className="text-left"><p className="text-lg font-extrabold text-brand-700">#{o.order_no}</p><p className="text-xs text-slate-500">{dateTime(o.created_at)}</p></button>
              <div className="min-w-40 flex-1"><p className="font-semibold">{o.customer_name}</p><a href={`tel:${o.phone}`} className="text-sm text-brand-600">{o.phone}</a></div>
              <div className="text-right"><p className="font-extrabold">{money(o.total)}</p><p className="text-xs text-slate-500">{o.payment_method}</p></div>
              <select aria-label="Holat" value={o.status} onChange={(e) => change(o, e.target.value as OrderStatus)} disabled={o.status === "delivered" || o.status === "cancelled"}
                className={`rounded-full px-3 py-2 text-sm font-bold ring-1 ring-inset outline-none ${STATUS_COLOR[o.status]}`}>
                {ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
              </select>
            </div>
            {open === o.id && (
              <div className="border-t bg-surface/60 p-4 text-sm">
                <p><b>Manzil:</b> {o.address}</p>{o.note && <p className="mt-1"><b>Izoh:</b> {o.note}</p>}
                <ul className="mt-3 divide-y divide-slate-200 rounded-xl bg-white ring-1 ring-slate-200">
                  {o.order_items.map((i, k) => <li key={k} className="flex justify-between gap-3 px-3 py-2"><span>{i.name} <span className="text-slate-400">× {num(i.quantity)} {i.unit}</span></span><b>{money(i.unit_price * i.quantity)}</b></li>)}
                </ul>
                <p className="mt-3 text-right text-slate-500">Mahsulotlar: {money(o.subtotal)} · Yetkazib berish: {money(o.delivery_fee)} · <b className="text-navy">Jami: {money(o.total)}</b></p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
