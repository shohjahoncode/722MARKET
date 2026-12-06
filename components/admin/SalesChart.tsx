"use client";
import { useState } from "react";
import { money } from "@/lib/format";

type Point = { label: string; revenue: number; orders: number };
const TABS = [["daily", "Kunlik"], ["weekly", "Haftalik"], ["monthly", "Oylik"], ["yearly", "Yillik"]] as const;

export function SalesChart({ data }: { data: Record<string, Point[]> }) {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("daily");
  const [hover, setHover] = useState<number | null>(null);
  const pts = data[tab] ?? [];
  const max = Math.max(1, ...pts.map((p) => Number(p.revenue)));
  const W = 800, H = 260, pad = { l: 8, r: 8, t: 16, b: 28 };
  const bw = (W - pad.l - pad.r) / Math.max(1, pts.length);
  const cur = hover !== null ? pts[hover] : null;
  const total = pts.reduce((s, p) => s + Number(p.revenue), 0);

  return (
    <div className="card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-extrabold">Savdo dinamikasi</h2>
          <p className="text-sm text-slate-500">{cur ? <><b className="text-navy">{cur.label}</b>: {money(cur.revenue)} · {cur.orders} ta buyurtma</> : <>Davr bo‘yicha jami: <b className="text-navy">{money(total)}</b></>}</p>
        </div>
        <div className="flex rounded-xl bg-surface p-1" role="tablist">
          {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => { setTab(k); setHover(null); }} className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${tab === k ? "bg-brand-600 text-white shadow" : "text-slate-600 hover:text-navy"}`}>{l}</button>)}
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-64 w-full" role="img" aria-label="Savdo grafigi" onMouseLeave={() => setHover(null)}>
        {[0.25, 0.5, 0.75, 1].map((g) => <line key={g} x1={pad.l} x2={W - pad.r} y1={pad.t + (H - pad.t - pad.b) * (1 - g)} y2={pad.t + (H - pad.t - pad.b) * (1 - g)} stroke="#E2E8F0" strokeDasharray="4 4" />)}
        {pts.map((p, i) => {
          const h = (Number(p.revenue) / max) * (H - pad.t - pad.b);
          const x = pad.l + i * bw + bw * 0.15;
          const show = pts.length <= 12 || i % Math.ceil(pts.length / 10) === 0;
          return (
            <g key={i} onMouseEnter={() => setHover(i)}>
              <rect x={pad.l + i * bw} y={0} width={bw} height={H} fill="transparent" />
              <rect x={x} y={H - pad.b - h} width={bw * 0.7} height={Math.max(h, Number(p.revenue) > 0 ? 2 : 0)} rx={4} fill={hover === i ? "#E3262B" : "#1747C5"} />
              {show && <text x={x + bw * 0.35} y={H - 8} textAnchor="middle" fontSize="11" fill="#64748B">{p.label}</text>}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
