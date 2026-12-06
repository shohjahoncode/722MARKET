"use client";
import { useEffect, useState } from "react";
import { SETTING_GROUPS } from "@/lib/admin-schema";

export function SettingsForm({ group }: { group: keyof typeof SETTING_GROUPS }) {
  const g = SETTING_GROUPS[group];
  const [v, setV] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [state, setState] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => { fetch("/api/admin/settings").then((r) => r.json()).then((j) => { setV(j.settings ?? {}); setLoading(false); }); }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault(); setState(null);
    const body = Object.fromEntries(g.keys.map((k) => [k.key, v[k.key] ?? ""]));
    const r = await fetch("/api/admin/settings", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    setState(r.ok ? { ok: true, text: "Saqlandi. O‘zgarishlar saytda darhol ko‘rinadi." } : { ok: false, text: j.error ?? "Saqlab bo‘lmadi" });
  }

  if (loading) return <div className="skeleton h-64 w-full max-w-2xl" />;
  return (
    <form onSubmit={save} className="card max-w-2xl space-y-4 p-6">
      <h2 className="text-lg font-extrabold">{g.title}</h2>
      {g.keys.map((k) => (
        <div key={k.key}>
          <label className="label" htmlFor={k.key}>{k.label}</label>
          {k.multiline ? <textarea id={k.key} className="input min-h-24" value={v[k.key] ?? ""} onChange={(e) => setV({ ...v, [k.key]: e.target.value })} />
            : <input id={k.key} className="input" value={v[k.key] ?? ""} onChange={(e) => setV({ ...v, [k.key]: e.target.value })} />}
          {k.hint && <p className="mt-1 text-xs text-slate-400">{k.hint}</p>}
        </div>
      ))}
      {state && <p role="status" className={`rounded-xl p-3 text-sm ${state.ok ? "bg-emerald-50 text-emerald-700" : "bg-accent-50 text-accent-700"}`}>{state.text}</p>}
      <button className="btn-primary">Saqlash</button>
    </form>
  );
}
