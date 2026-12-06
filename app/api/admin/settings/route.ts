import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { serviceClient } from "@/lib/supabase";
import { ALL_SETTING_KEYS } from "@/lib/admin-schema";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const g = await guard(req); if (g instanceof NextResponse) return g;
  const { data } = await serviceClient().from("settings").select("key,value");
  return NextResponse.json({ settings: Object.fromEntries((data ?? []).map((r) => [r.key, r.value])) });
}

export async function PUT(req: Request) {
  const g = await guard(req); if (g instanceof NextResponse) return g;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const rows = Object.entries(body)
    .filter(([k]) => ALL_SETTING_KEYS.includes(k))
    .map(([key, v]) => ({ key, value: String(v ?? "").slice(0, 2000) }));
  for (const r of rows) {
    if (["delivery_fee", "free_delivery_from"].includes(r.key) && !/^\d*$/.test(r.value))
      return NextResponse.json({ error: "Narx faqat raqamlardan iborat bo‘lsin" }, { status: 400 });
    if (r.key === "payment_methods" && !r.value.trim())
      return NextResponse.json({ error: "Kamida bitta to‘lov usuli bo‘lsin" }, { status: 400 });
  }
  const { error } = await serviceClient().from("settings").upsert(rows);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
