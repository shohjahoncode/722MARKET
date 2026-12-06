"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/CartProvider";
import { EmptyState } from "@/components/ProductCard";
import { money, num } from "@/lib/format";

const ORDERS_KEY = "722-my-orders";

export default function CheckoutPage() {
  const { lines, ready, subtotal, delivery, total, cfg, clear } = useCart();
  const router = useRouter();
  const [f, setF] = useState({ name: "", phone: "+998", address: "", note: "", payment: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({});

  useEffect(() => { setF((v) => (v.payment ? v : { ...v, payment: cfg.paymentMethods[0] ?? "" })); }, [cfg.paymentMethods]);

  if (!ready) return <div className="container-x py-8"><div className="skeleton h-96 w-full" /></div>;
  if (!lines.length) return <div className="container-x py-12"><EmptyState title="Savatingiz bo‘sh" href="/mahsulotlar" cta="Mahsulotlarga o‘tish" /></div>;

  function validate() {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 2) e.name = "Ism va familiyani kiriting";
    if (!/^\+998\d{9}$/.test(f.phone.replace(/[\s()-]/g, ""))) e.phone = "Telefon +998 XX XXX XX XX ko‘rinishida bo‘lsin";
    if (f.address.trim().length < 5) e.address = "Manzilni to‘liq kiriting";
    if (!f.payment) e.payment = "To‘lov usulini tanlang";
    setFieldErr(e);
    return Object.keys(e).length === 0;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (!validate()) return;
    setBusy(true);
    try {
      const r = await fetch("/api/orders", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...f, items: lines.map((l) => ({ id: l.id, qty: l.qty })) }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setErr(j.error ?? "Buyurtmani yuborib bo‘lmadi. Qayta urinib ko‘ring."); return; }
      try {
        const prev = JSON.parse(localStorage.getItem(ORDERS_KEY) ?? "[]");
        localStorage.setItem(ORDERS_KEY, JSON.stringify([{ no: j.orderNo, phone: f.phone.replace(/[\s()-]/g, "") }, ...prev].slice(0, 20)));
      } catch { /* ignore */ }
      clear();
      router.push(`/buyurtmalarim?yangi=${j.orderNo}`);
    } catch {
      setErr("Tarmoq xatosi. Internetni tekshirib, qayta urinib ko‘ring.");
    } finally { setBusy(false); }
  }

  const Err = ({ k }: { k: string }) => (fieldErr[k] ? <p className="mt-1 text-xs text-accent-600">{fieldErr[k]}</p> : null);
  return (
    <div className="container-x py-8">
      <h1 className="mb-6 text-2xl font-extrabold sm:text-3xl">Buyurtmani rasmiylashtirish</h1>
      <form onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="card space-y-4 p-5 sm:p-6">
          <div><label className="label" htmlFor="name">Ism va familiya</label><input id="name" className="input" autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Ali Valiyev" /><Err k="name" /></div>
          <div><label className="label" htmlFor="phone">Telefon raqami</label><input id="phone" className="input" inputMode="tel" autoComplete="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="+998 90 123 45 67" /><Err k="phone" /></div>
          <div><label className="label" htmlFor="address">Yetkazib berish manzili</label><textarea id="address" className="input min-h-20" autoComplete="street-address" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} placeholder="Xonqa tumani, ... ko‘chasi, ... uy" /><Err k="address" /></div>
          <div><label className="label" htmlFor="note">Qo‘shimcha izoh <span className="font-normal text-slate-400">(ixtiyoriy)</span></label><textarea id="note" className="input min-h-16" maxLength={500} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></div>
          <fieldset><legend className="label">To‘lov usuli</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {cfg.paymentMethods.map((m) => (
                <label key={m} className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 p-3.5 text-sm font-semibold transition ${f.payment === m ? "border-brand-600 bg-brand-50" : "border-slate-200 hover:border-brand-200"}`}>
                  <input type="radio" name="payment" className="h-4 w-4 accent-brand-600" checked={f.payment === m} onChange={() => setF({ ...f, payment: m })} />{m}
                </label>
              ))}
            </div><Err k="payment" />
          </fieldset>
        </div>

        <aside className="card h-fit p-5 lg:sticky lg:top-28">
          <h2 className="text-lg font-bold">Buyurtmangiz</h2>
          <ul className="mt-3 max-h-60 space-y-2 overflow-y-auto text-sm">
            {lines.map((l) => <li key={l.id} className="flex justify-between gap-3"><span className="line-clamp-1 text-slate-600">{l.name} <span className="text-slate-400">× {num(l.qty)} {l.unit}</span></span><span className="shrink-0 font-semibold">{money(l.price * l.qty)}</span></li>)}
          </ul>
          <dl className="mt-4 space-y-2 border-t pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">Mahsulotlar</dt><dd className="font-semibold">{money(subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Yetkazib berish</dt><dd className="font-semibold">{delivery === 0 ? <span className="text-emerald-600">Bepul</span> : money(delivery)}</dd></div>
            <div className="flex justify-between border-t pt-3 text-base"><dt className="font-bold">Jami</dt><dd className="font-extrabold text-brand-700">{money(total)}</dd></div>
          </dl>
          {err && <p role="alert" className="mt-4 rounded-xl bg-accent-50 p-3 text-sm text-accent-700">{err}</p>}
          <button disabled={busy} className="btn-red mt-5 w-full !py-3 text-base">{busy ? "Yuborilmoqda…" : "Buyurtma berish"}</button>
          <Link href="/savat" className="btn-ghost mt-2 w-full">← Savatga qaytish</Link>
        </aside>
      </form>
    </div>
  );
}
