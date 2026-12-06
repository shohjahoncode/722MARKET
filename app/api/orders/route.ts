import { NextResponse } from "next/server";
import { z } from "zod";
import { clientIp, rateLimit } from "@/lib/auth";
import { serviceClient } from "@/lib/supabase";
import { sendOrderNotification } from "@/lib/telegram";

export const dynamic = "force-dynamic";

const phoneRe = /^\+998\d{9}$/;
const Body = z.object({
  name: z.string().trim().min(2, "Ism va familiyani kiriting").max(100),
  phone: z.string().transform((s) => s.replace(/[\s()-]/g, "")).pipe(z.string().regex(phoneRe, "Telefon raqami +998XXXXXXXXX ko‘rinishida bo‘lsin")),
  address: z.string().trim().min(5, "Manzilni to‘liq kiriting").max(300),
  note: z.string().trim().max(500).optional().default(""),
  payment: z.string().trim().min(1).max(40),
  items: z.array(z.object({ id: z.string().uuid(), qty: z.number().positive().max(999) })).min(1).max(100),
});

export async function POST(req: Request) {
  if (!rateLimit(`order:${clientIp(req)}`, 8, 10 * 60_000))
    return NextResponse.json({ error: "Juda ko‘p so‘rov. Biroz kutib qayta urinib ko‘ring." }, { status: 429 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Ma’lumot noto‘g‘ri" }, { status: 400 });
  const b = parsed.data;

  const db = serviceClient();
  const { data, error } = await db.rpc("create_order", {
    p_name: b.name, p_phone: b.phone, p_address: b.address, p_note: b.note, p_payment: b.payment, p_items: b.items,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  // Telegram xatosi buyurtmani bekor qilmaydi; natija notification_logs'ga yoziladi.
  const telegram = await sendOrderNotification(data.id);
  return NextResponse.json({ orderNo: data.order_no, total: data.total, telegram });
}
