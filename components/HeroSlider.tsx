"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Promotion } from "@/lib/types";
import { LogoMark } from "./Logo";

type Slide = { title: string; text: string; image: string | null; href: string; badge?: string };

export function HeroSlider({ promos, title, subtitle }: { promos: Promotion[]; title: string; subtitle: string }) {
  const slides: Slide[] = [
    { title, text: subtitle, image: null, href: "/mahsulotlar", badge: "722 MARKET" },
    ...promos.map((p) => ({ title: p.title, text: p.description ?? "", image: p.image_url, href: p.link || "/chegirmalar", badge: p.discount_percent ? `−${p.discount_percent}%` : "Aksiya" })),
  ];
  const [i, setI] = useState(0);
  const hover = useRef(false);
  useEffect(() => {
    if (slides.length < 2) return;
    const t = setInterval(() => { if (!hover.current) setI((v) => (v + 1) % slides.length); }, 6000);
    return () => clearInterval(t);
  }, [slides.length]);

  return (
    <section className="relative overflow-hidden rounded-3xl" onMouseEnter={() => (hover.current = true)} onMouseLeave={() => (hover.current = false)} aria-roledescription="carousel" aria-label="Aksiyalar">
      <div className="flex transition-transform duration-700 ease-out" style={{ transform: `translateX(-${i * 100}%)` }}>
        {slides.map((s, k) => (
          <Link key={k} href={s.href} className="relative block min-h-[220px] w-full shrink-0 sm:min-h-[320px] lg:min-h-[400px]" aria-hidden={k !== i} tabIndex={k === i ? 0 : -1}>
            {s.image ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.image} alt={s.title} className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-r from-navy/80 via-navy/40 to-transparent" />
              </>
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-brand-700 via-brand-600 to-brand-500">
                <div className="absolute -right-16 -top-16 h-72 w-72 rounded-full bg-accent-500/90" />
                <div className="absolute -bottom-24 right-24 h-64 w-64 rounded-full bg-white/10" />
                <LogoMark size={260} className="absolute -right-4 top-1/2 hidden -translate-y-1/2 rounded-full bg-white p-1 shadow-2xl sm:block lg:right-16 lg:!h-[300px] lg:!w-[300px]" />
              </div>
            )}
            <div className="relative flex h-full min-h-[220px] max-w-2xl flex-col justify-center px-6 py-8 text-white sm:min-h-[320px] sm:px-12 lg:min-h-[400px]">
              {s.badge && <span className="mb-4 w-fit rounded-full bg-white/15 px-3 py-1 text-xs font-bold tracking-wide ring-1 ring-white/30">{s.badge}</span>}
              <h1 className="text-2xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">{s.title}</h1>
              {s.text && <p className="mt-3 max-w-lg text-sm text-white/85 sm:text-base">{s.text}</p>}
              <span className="btn-red mt-6 w-fit">Xarid qilish →</span>
            </div>
          </Link>
        ))}
      </div>
      {slides.length > 1 && (
        <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
          {slides.map((_, k) => <button key={k} onClick={() => setI(k)} aria-label={`${k + 1}-banner`} className={`h-2 rounded-full transition-all ${k === i ? "w-7 bg-white" : "w-2 bg-white/50"}`} />)}
        </div>
      )}
    </section>
  );
}
