import { NextResponse } from "next/server";
import { sessionClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== req.headers.get("host"))
    return NextResponse.json({ error: "Noto‘g‘ri so‘rov manbai" }, { status: 403 });
  await sessionClient().auth.signOut();
  return NextResponse.json({ ok: true });
}
