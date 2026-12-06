import Link from "next/link";
import { serviceClient } from "@/lib/supabase";
import { dateTime, money, num, STATUS_COLOR, STATUS_LABEL, type OrderStatus } from "@/lib/format";
import { SalesChart } from "@/components/admin/SalesChart";

export default async function Dashboard() {
  const db = serviceClient();
  const [stats, d, w, m, y, recent, low] = await Promise.all([
    db.rpc("admin_stats"),
    db.rpc("sales_series", { p_range: "daily" }), db.rpc("sales_series", { p_range: "weekly" }),
    db.rpc("sales_series", { p_range: "monthly" }), db.rpc("sales_series", { p_range: "yearly" }),
    db.from("orders").select("id,order_no,customer_name,total,status,created_at").order("created_at", { ascending: false }).limit(8),
    db.from("products").select("id,name,stock,unit,low_stock_threshold").eq("is_active", true).order("stock").limit(30),
  ]);

  if (stats.error) {
    return <div className="card p-6 text-sm text-accent-700">Statistikani yuklab bo‘lmadi: {stats.error.message}. <code>supabase/schema.sql</code> to‘liq ishga tushirilganini tekshiring.</div>;
  }
  const s = stats.data as Record<string, number>;
  const lowItems = (low.data ?? []).filter((p) => Number(p.stock) <= Number(p.low_stock_threshold)).slice(0, 6);
  const series = (r: { data: any }) => (r.data ?? []).map((x: any) => ({ label: x.label, revenue: Number(x.revenue), orders: Number(x.orders) }));

  const cards: { t: string; v: string; tone?: "red" | "blue" | "green" }[] = [
    { t: "Bugungi savdo", v: money(s.today), tone: "blue" }, { t: "Kechagi savdo", v: money(s.yesterday) },
    { t: "Haftalik savdo", v: money(s.week) }, { t: "Oylik savdo", v: money(s.month) }, { t: "Yillik savdo", v: money(s.year) },
    { t: "Umumiy tushum", v: money(s.revenue), tone: "blue" }, { t: "Tannarx", v: money(s.cost) }, { t: "Xarajatlar", v: money(s.expenses), tone: "red" },
    { t: "Sof foyda", v: money(s.profit), tone: s.profit >= 0 ? "green" : "red" },
    { t: "Buyurtmalar soni", v: String(s.orders) }, { t: "Yangi buyurtmalar", v: String(s.new_orders), tone: s.new_orders > 0 ? "red" : undefined },
    { t: "Mijozlar soni", v: String(s.customers) }, { t: "Mahsulotlar soni", v: String(s.products) },
    { t: "Ombordagi qoldiqlar", v: `${num(s.stock_units)} birlik` }, { t: "Ombor qiymati (tannarxda)", v: money(s.stock_value) },
  ];
  const ring = { blue: "ring-brand-200 bg-brand-50", red: "ring-accent-100 bg-accent-50", green: "ring-emerald-200 bg-emerald-50" } as const;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {cards.map((c) => (
          <div key={c.t} className={`rounded-2xl p-4 shadow-card ring-1 ${c.tone ? ring[c.tone] : "bg-white ring-slate-100"}`}>
            <p className="text-xs font-medium text-slate-500">{c.t}</p>
            <p className={`mt-1.5 text-lg font-extrabold sm:text-xl ${c.tone === "red" ? "text-accent-600" : c.tone === "green" ? "text-emerald-700" : c.tone === "blue" ? "text-brand-700" : "text-navy"}`}>{c.v}</p>
          </div>
        ))}
      </div>

      <SalesChart data={{ daily: series(d), weekly: series(w), monthly: series(m), yearly: series(y) }} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card overflow-hidden lg:col-span-2">
          <div className="flex items-center justify-between p-5 pb-3"><h2 className="font-extrabold">So‘nggi buyurtmalar</h2><Link href="/admin/buyurtmalar" className="text-sm font-semibold text-brand-600 hover:underline">Barchasi →</Link></div>
          <table className="w-full text-left text-sm"><tbody className="divide-y divide-slate-100">
            {(recent.data ?? []).length === 0 && <tr><td className="p-8 text-center text-slate-500">Hozircha buyurtmalar yo‘q</td></tr>}
            {(recent.data ?? []).map((o) => (
              <tr key={o.id}><td className="px-5 py-3 font-bold">#{o.order_no}</td><td className="px-2 py-3">{o.customer_name}</td><td className="hidden px-2 py-3 text-slate-500 sm:table-cell">{dateTime(o.created_at)}</td><td className="px-2 py-3 font-semibold">{money(o.total)}</td>
                <td className="px-5 py-3 text-right"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset ${STATUS_COLOR[o.status as OrderStatus]}`}>{STATUS_LABEL[o.status as OrderStatus]}</span></td></tr>
            ))}
          </tbody></table>
        </div>
        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between"><h2 className="font-extrabold">Kam qolgan mahsulotlar</h2>{s.low_stock > 0 && <span className="rounded-full bg-accent-50 px-2 py-0.5 text-xs font-bold text-accent-600">{s.low_stock}</span>}</div>
          {lowItems.length === 0 ? <p className="text-sm text-slate-500">Hammasi yetarli ✓</p> : (
            <ul className="space-y-2.5 text-sm">{lowItems.map((p) => <li key={p.id} className="flex justify-between gap-3"><span className="line-clamp-1">{p.name}</span><b className={Number(p.stock) <= 0 ? "text-accent-600" : "text-amber-600"}>{num(p.stock)} {p.unit}</b></li>)}</ul>
          )}
          <Link href="/admin/ombor" className="btn-ghost mt-4 w-full !py-2">Omborni ochish</Link>
        </div>
      </div>
    </div>
  );
}
