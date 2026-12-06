"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogoMark } from "@/components/Logo";
import { browserClient } from "@/lib/supabase-browser";

export default function AdminLogin() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ identifier, password }) });
      if (r.ok) { router.replace("/admin"); router.refresh(); return; }
      setErr((await r.json().catch(() => ({}))).error ?? "Kirishda xatolik");
    } catch { setErr("Tarmoq xatosi. Qayta urinib ko‘ring."); }
    finally { setBusy(false); }
  }
  async function forgotPassword() {
    if (!identifier.includes("@")) {
      setErr("Parolni tiklash uchun emailingizni kiriting.");
      return;
    }

    setBusy(true);
    setErr("");

    try {
      const { error } = await browserClient.auth.resetPasswordForEmail(
        identifier.trim(),
        {
          redirectTo: `${window.location.origin}/reset-password`,
        }
      );

      if (error) {
        setErr(error.message);
      } else {
        setErr("Parolni tiklash havolasi emailingizga yuborildi.");
      }
    } catch {
      setErr("Xatolik yuz berdi. Qayta urinib ko‘ring.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-brand-800 p-4">
      <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-accent-500/90" />
      <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-white/10" />
      <form onSubmit={submit} className="relative w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl" autoComplete="on">
        <div className="mb-6 flex flex-col items-center text-center">
          <LogoMark size={88} />
          <h1 className="mt-4 text-2xl font-extrabold text-navy">Boshqaruv paneli</h1>
          <p className="mt-1 text-sm text-slate-500">722 MARKET · Faqat administratorlar uchun</p>
        </div>
        <label className="label" htmlFor="id">Foydalanuvchi nomi yoki email</label>
        <input id="id" className="input" autoComplete="username" value={identifier} onChange={(e) => setIdentifier(e.target.value)} required />
        <label className="label mt-4" htmlFor="pw">Parol</label>
        <div className="relative">
          <input id="pw" className="input pr-20" type={show ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button type="button" onClick={() => setShow((v) => !v)} className="absolute inset-y-0 right-3 text-xs font-semibold text-brand-600">{show ? "Yashirish" : "Ko‘rsatish"}</button>
        </div>
        <button
          type="button"
          onClick={forgotPassword}
          disabled={busy}
          className="mt-3 text-sm font-semibold text-brand-600 hover:underline"
        >
          Parolni unutdingizmi?
        </button>
        {err && <p role="alert" className="mt-4 rounded-xl bg-accent-50 p-3 text-sm text-accent-700">{err}</p>}
        <button disabled={busy} className="btn-primary mt-6 w-full !py-3 text-base">{busy ? "Tekshirilmoqda…" : "Kirish"}</button>
      </form>
    </div>
  );
}
