import { NextResponse } from "next/server";
import { serviceClient, sessionClient } from "./supabase";

export type Admin = { id: string; email: string | undefined; name: string | null };

/** Serverda sessiya + admin rolini tekshiradi. Brauzerga ishonmaydi. */
export async function getAdmin(): Promise<Admin | null> {
  const sb = sessionClient();
  const { data: { user } } = await sb.auth.getUser(); // JWT'ni Supabase serverida tekshiradi
  if (!user) return null;
  const { data: p } = await serviceClient().from("profiles").select("role, full_name").eq("id", user.id).maybeSingle();
  if (!p || p.role !== "admin") return null;
  return { id: user.id, email: user.email, name: p.full_name };
}

/**
 * Har bir admin API'da chaqiriladi (middleware'dan tashqari ikkinchi himoya qatlami).
 * O‘zgartiruvchi so‘rovlarda Origin tekshiriladi (CSRF).
 */
export async function guard(req: Request): Promise<Admin | NextResponse> {
  if (!["GET", "HEAD"].includes(req.method)) {
    const origin = req.headers.get("origin");
    const host = req.headers.get("host");
    if (!origin || !host || new URL(origin).host !== host) {
      return NextResponse.json({ error: "Noto‘g‘ri so‘rov manbai" }, { status: 403 });
    }
  }
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Ruxsat yo‘q" }, { status: 401 });
  return admin;
}

export const clientIp = (req: Request) =>
  (req.headers.get("x-forwarded-for")?.split(",")[0] ?? req.headers.get("x-real-ip") ?? "unknown").trim();

/** Oddiy xotira ichidagi cheklov (buyurtma spami uchun). Serverless'da har instansiyada alohida. */
const buckets = new Map<string, number[]>();
export function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const arr = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= max) { buckets.set(key, arr); return false; }
  arr.push(now); buckets.set(key, arr);
  return true;
}
