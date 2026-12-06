"use client";
import { useCallback, useEffect, useState } from "react";
import { dateTime, money, STATUS_LABEL, type OrderStatus } from "@/lib/format";

type Rep = { revenue: number; cost: number; expenses: number; profit: number; orders: number; cancelled: number; delivery_income: number; avg_order: number };
const iso = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

function csv(name: string, header: string[], rows: (string | number)[][]) {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const body = [header, ...rows].map((r) => r.map(esc).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["﻿" + body], { type: "text/csv;charset=utf-8" })); // BOM: Excel'da o‘zbek harflari to‘g‘ri ochiladi
  const a = document.createElement("a"); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url);
}

export function ReportView({ withOrders = false }: { withOrders?: boolean }) {
  const now = new Date();
  const [from, setFrom] = useState(iso(new Date(now.getFullYear(), now.getMonth(), 1)));
  const [to, setTo] = useState(iso(now));
  const [rep, setRep] = useState<Rep | null>(null);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    setErr("");
    const r = await fetch(`/api/admin/report?from=${from}&to=${to}`); const j = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(j.error ?? "Hisobotni yuklab bo‘lmadi"); return; }
    setRep(j.report); setExpenses(j.expenses);
    if (withOrders) { const o = await fetch(`/api/admin/orders?from=${from}&to=${to}`); setOrders((await o.json().catch(() => ({}))).orders ?? []); }
  }, [from, to, withOrders]);
  useEffect(() => { load(); }, [load]);

  const preset = (days: number) => { const e = new Date(); const s = new Date(); s.setDate(e.getDate() - days + 1); setFrom(iso(s)); setTo(iso(e)); };
  const cards = rep ? [
    { t: "Tushum", v: money(rep.revenue), c: "text-brand-700" }, { t: "Tannarx", v: money(rep.cost) }, { t: "Xarajatlar", v: money(rep.expenses), c: "text-accent-600" },
    { t: "Sof foyda", v: money(rep.profit), c: rep.profit >= 0 ? "text-emerald-700" : "text-accent-600" },
    { t: "Buyurtmalar", v: String(rep.orders) }, { t: "Bekor qilingan", v: String(rep.cancelled) }, { t: "O‘rtacha chek", v: money(rep.avg_order) }, { t: "Yetkazib berishdan", v: money(rep.delivery_income) },
  ] : [];

  return (
    <div className="space-y-5">
      <div className="no-print card flex flex-wrap items-end gap-3 p-4">
        <div><label className="label">Dan</label><input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <div><label className="label">Gacha</label><input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></div>
        <div className="flex gap-2"><button className="btn-ghost !py-2.5" onClick={() => preset(1)}>Bugun</button><button className="btn-ghost !py-2.5" onClick={() => preset(7)}>7 kun</button><button className="btn-ghost !py-2.5" onClick={() => preset(30)}>30 kun</button><button className="btn-ghost !py-2.5" onClick={() => preset(365)}>1 yil</button></div>
        <div className="ml-auto flex gap-2">
          <button className="btn-ghost !py-2.5" disabled={!rep} onClick={() => rep && csv(`moliya_${from}_${to}.csv`, ["Ko‘rsatkich", "Qiymat"], [["Davr", `${from} — ${to}`], ["Tushum", rep.revenue], ["Tannarx", rep.cost], ["Xarajatlar", rep.expenses], ["Sof foyda", rep.profit], ["Buyurtmalar", rep.orders]])}>Excel (CSV)</button>
          {withOrders && <button className="btn-ghost !py-2.5" disabled={!orders.length} onClick={() => csv(`buyurtmalar_${from}_${to}.csv`, ["Raqam", "Sana", "Mijoz", "Telefon", "Manzil", "To‘lov", "Holat", "Mahsulotlar", "Yetkazib berish", "Jami"], orders.map((o) => [o.order_no, dateTime(o.created_at), o.customer_name, o.phone, o.address, o.payment_method, STATUS_LABEL[o.status as OrderStatus], o.subtotal, o.delivery_fee, o.total]))}>Buyurtmalar (Excel)</button>}
          <button className="btn-primary !py-2.5" onClick={() => window.print()}>PDF / Chop etish</button>
        </div>
      </div>
      <p className="hidden text-sm print:block">722 MARKET hisoboti: {from} — {to}</p>
      {err && <p className="rounded-xl bg-accent-50 p-3 text-sm text-accent-700">{err}</p>}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {!rep && !err && Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton h-20" />)}
        {cards.map((c) => <div key={c.t} className="card p-4"><p className="text-xs text-slate-500">{c.t}</p><p className={`mt-1 text-lg font-extrabold ${c.c ?? ""}`}>{c.v}</p></div>)}
      </div>
      <p className="text-xs text-slate-400">Hisob-kitob: tushum = bekor qilinmagan buyurtmalar summasi; sof foyda = tushum − tannarx − xarajatlar (tanlangan davr uchun, haqiqiy yozuvlardan).</p>

      {withOrders && (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm"><thead className="bg-surface text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">№</th><th className="px-4 py-3">Sana</th><th className="px-4 py-3">Mijoz</th><th className="px-4 py-3">Holat</th><th className="px-4 py-3 text-right">Jami</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{orders.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-slate-500">Bu davrda buyurtma yo‘q</td></tr>}
              {orders.map((o) => <tr key={o.id}><td className="px-4 py-2.5 font-bold">#{o.order_no}</td><td className="px-4 py-2.5">{dateTime(o.created_at)}</td><td className="px-4 py-2.5">{o.customer_name}</td><td className="px-4 py-2.5">{STATUS_LABEL[o.status as OrderStatus]}</td><td className="px-4 py-2.5 text-right font-semibold">{money(o.total)}</td></tr>)}</tbody></table>
        </div>
      )}
      {expenses.length > 0 && (
        <div className="card overflow-x-auto"><h2 className="p-4 pb-2 font-extrabold">Davr xarajatlari</h2>
          <table className="w-full text-left text-sm"><tbody className="divide-y divide-slate-100">{expenses.map((e) => <tr key={e.id}><td className="px-4 py-2.5">{e.spent_at}</td><td className="px-4 py-2.5">{e.title}</td><td className="px-4 py-2.5 text-slate-500">{e.category}</td><td className="px-4 py-2.5 text-right font-semibold">{money(e.amount)}</td></tr>)}</tbody></table>
        </div>
      )}
    </div>
  );
}
