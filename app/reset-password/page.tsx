
"use client";

import { useState } from "react";
import { browserClient } from "@/lib/supabase-browser";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");

    if (password.length < 8) {
      setMessage("Parol kamida 8 ta belgidan iborat bo‘lsin.");
      return;
    }

    if (password !== confirm) {
      setMessage("Parollar bir xil emas.");
      return;
    }

    setLoading(true);

    try {
      const { data: { session } } =
        await browserClient.auth.getSession();

      if (!session) {
        setMessage("Tiklash havolasi yaroqsiz yoki muddati tugagan. Yangi havola so‘rang.");
        return;
      }

      const { error } = await browserClient.auth.updateUser({
        password,
      });

      if (error) {
        setMessage(error.message);
        return;
      }

      await browserClient.auth.signOut({ scope: "global" });

      window.location.href = "/admin/login";
    } catch {
      setMessage("Xatolik yuz berdi. Qayta urinib ko‘ring.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{
      maxWidth: 420,
      margin: "80px auto",
      padding: 24,
      fontFamily: "Arial"
    }}>
      <h1>722 MARKET</h1>
      <h2>Yangi parol o‘rnatish</h2>

      <form onSubmit={handleSubmit}>
        <label>Yangi parol</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
          style={{ display: "block", width: "100%", padding: 12, margin: "8px 0 18px" }}
        />

        <label>Parolni takrorlang</label>
        <input
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
          style={{ display: "block", width: "100%", padding: 12, margin: "8px 0 18px" }}
        />

        <button
          type="submit"
          disabled={loading}
          style={{ width: "100%", padding: 14, cursor: "pointer" }}
        >
          {loading ? "Saqlanmoqda..." : "Parolni yangilash"}
        </button>
      </form>

      {message && <p style={{ color: "red" }}>{message}</p>}
    </main>
  );
}
