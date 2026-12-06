import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { serviceClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";
const D = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(req: Request) {
  const g = await guard(req); if (g instanceof NextResponse) return g;
  const sp = new URL(req.url).searchParams;
  const today = new Date().toISOString().slice(0, 10);
  const from = D.test(sp.get("from") ?? "") ? sp.get("from")! : today.slice(0, 8) + "01";
  const to = D.test(sp.get("to") ?? "") ? sp.get("to")! : today;
  const db = serviceClient();
  const [rep, expenses] = await Promise.all([
    db.rpc("finance_report", { p_from: from, p_to: to }),
    db.from("expenses").select("*").gte("spent_at", from).lte("spent_at", to).order("spent_at", { ascending: false }),
  ]);
  if (rep.error) return NextResponse.json({ error: rep.error.message }, { status: 500 });
  return NextResponse.json({ from, to, report: rep.data, expenses: expenses.data ?? [] });
}
