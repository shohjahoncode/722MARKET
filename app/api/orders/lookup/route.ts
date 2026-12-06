import { NextResponse } from "next/server";
import { z } from "zod";
import { clientIp, rateLimit } from "@/lib/auth";
import { serviceClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";
const Body = z.object({
  orderNo: z.coerce.number().int().positive(),
  phone: z.string().transform((s) => s.replace(/[\s()-]/g, "")).pipe(z.string().regex(/^\+998\d{9}$/)),
});

/** Buyurtma raqami VA telefon mos kelsagina ma’lumot qaytadi (boshqalar ma’lumotini ko‘rib bo‘lmaydi). */
export async function POST(req: Request) {
  if (!rateLimit(`lookup:${clientIp(req)}`, 30, 10 * 60_000))
    return NextResponse.json({ error: "Juda ko‘p so‘rov" }, { status: 429 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Buyurtma raqami yoki telefon noto‘g‘ri" }, { status: 400 });
  const { data } = await serviceClient()
    .from("orders")
    .select("order_no,status,total,subtotal,delivery_fee,payment_method,created_at,address,order_items(name,unit,quantity,unit_price)")
    .eq("order_no", p.data.orderNo).eq("phone", p.data.phone).maybeSingle();
  if (!data) return NextResponse.json({ error: "Buyurtma topilmadi" }, { status: 404 });
  return NextResponse.json({ order: data });
}
