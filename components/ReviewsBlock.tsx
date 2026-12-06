"use client";
import { useState } from "react";

type R = { author: string; rating: number; comment: string };
const Stars = ({ n }: { n: number }) => <span className="text-amber-400" aria-label={`${n} yulduz`}>{"★".repeat(n)}<span className="text-slate-200">{"★".repeat(5 - n)}</span></span>;

export function ReviewsBlock({ reviews }: { reviews: R[] }) {
  const [form, setForm] = useState({ author: "", rating: 5, comment: "" });
  const [state, setState] = useState<"idle" | "busy" | "ok" | string>("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("busy");
    const r = await fetch("/api/reviews", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(form) });
    if (r.ok) { setState("ok"); setForm({ author: "", rating: 5, comment: "" }); } else setState((await r.json().catch(() => ({}))).error ?? "Xatolik yuz berdi");
  }

  return (
    <section className="container-x mt-14">
      <h2 className="mb-5 flex items-center gap-3 text-xl font-extrabold sm:text-2xl"><span className="h-7 w-1.5 rounded-full bg-brand-600" />Mijozlar fikrlari</h2>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
          {reviews.length === 0 && <p className="card p-6 text-sm text-slate-500 sm:col-span-2">Hozircha fikrlar yo‘q. Birinchi bo‘lib fikr qoldiring!</p>}
          {reviews.map((r, i) => (
            <figure key={i} className="card p-5"><Stars n={r.rating} /><blockquote className="mt-2 text-sm leading-relaxed">{r.comment}</blockquote><figcaption className="mt-3 text-xs font-semibold text-slate-500">— {r.author}</figcaption></figure>
          ))}
        </div>
        <form onSubmit={submit} className="card space-y-3 p-5">
          <h3 className="font-bold">Fikr qoldiring</h3>
          <input className="input" placeholder="Ismingiz" required minLength={2} maxLength={80} value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} />
          <select className="input" value={form.rating} onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })} aria-label="Baho">
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)} ({n})</option>)}
          </select>
          <textarea className="input min-h-24" placeholder="Fikringiz" required minLength={3} maxLength={600} value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} />
          <button className="btn-primary w-full" disabled={state === "busy"}>{state === "busy" ? "Yuborilmoqda…" : "Yuborish"}</button>
          {state === "ok" && <p className="text-sm text-emerald-600">Rahmat! Fikringiz tekshiruvdan so‘ng saytda ko‘rinadi.</p>}
          {state !== "ok" && state !== "idle" && state !== "busy" && <p className="text-sm text-accent-600">{state}</p>}
        </form>
      </div>
    </section>
  );
}
