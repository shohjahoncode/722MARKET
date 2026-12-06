import { serviceClient } from "@/lib/supabase";
import { dateTime, money } from "@/lib/format";

export default async function Page() {
  const db = serviceClient();
  const [c, o] = await Promise.all([
    db.from("customers").select("*").order("created_at", { ascending: false }).limit(1000),
    db.from("orders").select("customer_id,total,status,created_at").neq("status", "cancelled").limit(20000),
  ]);
  const agg = new Map<string, { n: number; sum: number; last: string }>();
  for (const r of o.data ?? []) {
    if (!r.customer_id) continue;
    const a = agg.get(r.customer_id) ?? { n: 0, sum: 0, last: "" };
    a.n++; a.sum += Number(r.total); if (r.created_at > a.last) a.last = r.created_at; agg.set(r.customer_id, a);
  }
  const rows = c.data ?? [];
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">Jami mijozlar: <b className="text-navy">{rows.length}</b></p>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-surface text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Mijoz</th><th className="px-4 py-3">Telefon</th><th className="px-4 py-3">Manzil</th><th className="px-4 py-3 text-right">Buyurtmalar</th><th className="px-4 py-3 text-right">Xarid summasi</th><th className="px-4 py-3">Oxirgi</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 && <tr><td colSpan={6} className="p-10 text-center text-slate-500">Hozircha mijozlar yo‘q</td></tr>}
            {rows.map((r) => { const a = agg.get(r.id); return (
              <tr key={r.id}><td className="px-4 py-3 font-semibold">{r.full_name}</td><td className="px-4 py-3"><a className="text-brand-600" href={`tel:${r.phone}`}>{r.phone}</a></td><td className="max-w-xs truncate px-4 py-3 text-slate-600">{r.address}</td><td className="px-4 py-3 text-right">{a?.n ?? 0}</td><td className="px-4 py-3 text-right font-semibold">{money(a?.sum ?? 0)}</td><td className="px-4 py-3 text-slate-500">{a?.last ? dateTime(a.last) : "—"}</td></tr>
            ); })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
