import { NextResponse } from "next/server";
import { z } from "zod";
import { clientIp } from "@/lib/auth";
import { serviceClient, sessionClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";
const Body = z.object({ identifier: z.string().min(3).max(120), password: z.string().min(1).max(200) });
const GENERIC = "Login yoki parol noto‘g‘ri";
const MAX_FAILS = 5, WINDOW_MIN = 15;

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== req.headers.get("host"))
    return NextResponse.json({ error: "Noto‘g‘ri so‘rov manbai" }, { status: 403 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: GENERIC }, { status: 400 });
  const identifier = parsed.data.identifier.trim().toLowerCase();

  const db = serviceClient();
  const ip = clientIp(req);
  const since = new Date(Date.now() - WINDOW_MIN * 60_000).toISOString();

  // Urinishlarni cheklash: IP bo‘yicha ham, kiritilgan login bo‘yicha ham (bazada saqlanadi)
  const [byIp, byId] = await Promise.all([
    db.from("login_attempts").select("id", { count: "exact", head: true }).eq("ip", ip).eq("success", false).gte("created_at", since),
    db.from("login_attempts").select("id", { count: "exact", head: true }).eq("identifier", identifier).eq("success", false).gte("created_at", since),
  ]);
  if ((byIp.count ?? 0) >= MAX_FAILS || (byId.count ?? 0) >= MAX_FAILS)
    return NextResponse.json({ error: `Juda ko‘p urinish. ${WINDOW_MIN} daqiqadan keyin qayta urinib ko‘ring.` }, { status: 429 });

  const fail = async () => {
    await db.from("login_attempts").insert({ ip, identifier, success: false });
    return NextResponse.json({ error: GENERIC }, { status: 401 });
  };

  // Foydalanuvchi nomi yoki email
  let email = identifier;
  if (!identifier.includes("@")) {
    const { data: p } = await db.from("profiles").select("id").eq("username", identifier).eq("role", "admin").maybeSingle();
    if (!p) return fail();
    const { data: u } = await db.auth.admin.getUserById(p.id);
    if (!u?.user?.email) return fail();
    email = u.user.email;
  }

  const sb = sessionClient();
  const { data, error } = await sb.auth.signInWithPassword({ email, password: parsed.data.password });
  console.log("AUTH LOGIN:", error?.message ?? "SUCCESS", data.user?.id);
  if (error || !data.user) return fail();

  const { data: prof, error: profileError } = await db
    .from("profiles")
    .select("id, username, role")
    .eq("id", data.user.id)
    .maybeSingle();

  console.log("LOGIN USER ID:", data.user.id);
  console.log("PROFILE RESULT:", prof);
  console.log("PROFILE ERROR:", profileError);
  console.log("ADMIN PROFILE:", prof);
  if (prof?.role !== "admin") {
    await sb.auth.signOut(); // oddiy foydalanuvchi sessiyasi qoldirilmaydi
    return fail();
  }

  await db.from("login_attempts").insert({ ip, identifier, success: true });
  return NextResponse.json({ ok: true });
}
