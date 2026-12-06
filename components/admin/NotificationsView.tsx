"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { dateTime } from "@/lib/format";

const KIND: Record<string, string> = { telegram_new: "Telegram: yangi buyurtma", telegram_sync: "Telegram: holatni yangilash", telegram_callback: "Telegram: tugma bosildi" };

export function NotificationsView() {
  const [d, setD] = useState<{ notifications: any[]; logs: any[] }>({ notifications: [], logs: [] });
  const [msg, setMsg] = useState("");
  const load = useCallback(async () => { const r = await fetch("/api/admin/notifications"); setD(await r.json().catch(() => ({ notifications: [], logs: [] }))); }, []);
  useEffect(() => { load(); const t = setInterval(load, 30_000); return () => clearInterval(t); }, [load]);

  async function post(body: object) {
    const r = await fetch("/api/admin/notifications", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    return r.ok;
  }
  async function resend(orderId: string) {
    setMsg("Yuborilmoqda…");
    setMsg((await post({ action: "resend", orderId })) ? "Telegramga yuborildi ✓" : "Yuborib bo‘lmadi — pastdagi jurnalda sababini ko‘ring."); load();
  }
  const failed = d.logs.filter((l) => !l.ok);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="card p-5">
        <div className="mb-3 flex items-center justify-between"><h2 className="font-extrabold">Yangi buyurtmalar</h2><button className="text-sm font-semibold text-brand-600 hover:underline" onClick={async () => { await post({ action: "read_all" }); load(); }}>Hammasini o‘qilgan qilish</button></div>
        <ul className="divide-y divide-slate-100">
          {d.notifications.length === 0 && <li className="py-8 text-center text-sm text-slate-500">Bildirishnomalar yo‘q</li>}
          {d.notifications.map((n) => (
            <li key={n.id} className="flex items-start gap-3 py-3 text-sm">
              <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${n.is_read ? "bg-slate-200" : "bg-accent-500"}`} />
              <div className="flex-1"><p className="font-semibold">{n.title}</p><p className="text-slate-500">{n.body}</p><p className="text-xs text-slate-400">{dateTime(n.created_at)}</p></div>
              <Link href="/admin/buyurtmalar" className="text-xs font-semibold text-brand-600 hover:underline">Ochish</Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="card p-5">
        <h2 className="font-extrabold">Telegram jurnali</h2>
        <p className="mb-3 text-sm text-slate-500">{failed.length ? <span className="text-accent-600">{failed.length} ta muvaffaqiyatsiz urinish</span> : "Muvaffaqiyatsiz urinishlar yo‘q ✓"}</p>
        {msg && <p role="status" className="mb-3 rounded-xl bg-brand-50 p-2.5 text-sm text-brand-800">{msg}</p>}
        <ul className="divide-y divide-slate-100 text-sm">
          {d.logs.length === 0 && <li className="py-8 text-center text-slate-500">Jurnal bo‘sh</li>}
          {d.logs.map((l) => (
            <li key={l.id} className="py-2.5">
              <div className="flex items-center justify-between gap-2"><span className="font-semibold">{l.ok ? "✅" : "⚠️"} {KIND[l.kind] ?? l.kind}{l.orders?.order_no ? ` · #${l.orders.order_no}` : ""}</span><span className="text-xs text-slate-400">{dateTime(l.created_at)}</span></div>
              {l.error && <p className="mt-1 break-words text-xs text-accent-600">{l.error}</p>}
              {!l.ok && l.kind === "telegram_new" && l.order_id && <button onClick={() => resend(l.order_id)} className="mt-1.5 text-xs font-semibold text-brand-600 hover:underline">Qayta yuborish</button>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
