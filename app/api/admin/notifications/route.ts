import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { serviceClient } from "@/lib/supabase";
import { sendOrderNotification } from "@/lib/telegram";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const g = await guard(req); if (g instanceof NextResponse) return g;
  const db = serviceClient();
  const [n, l] = await Promise.all([
    db.from("notifications").select("*").order("created_at", { ascending: false }).limit(100),
    db.from("notification_logs").select("*, orders(order_no)").order("created_at", { ascending: false }).limit(100),
  ]);
  return NextResponse.json({ notifications: n.data ?? [], logs: l.data ?? [] });
}

/** { action: "read_all" } yoki { action: "resend", orderId } */
export async function POST(req: Request) {
  const g = await guard(req); if (g instanceof NextResponse) return g;
  const body = await req.json().catch(() => ({}));
  const db = serviceClient();
  if (body.action === "read_all") {
    await db.from("notifications").update({ is_read: true }).eq("is_read", false);
    return NextResponse.json({ ok: true });
  }
  if (body.action === "resend" && typeof body.orderId === "string") {
    const ok = await sendOrderNotification(body.orderId);
    return NextResponse.json({ ok }, { status: ok ? 200 : 502 });
  }
  return NextResponse.json({ error: "Noma’lum amal" }, { status: 400 });
}
