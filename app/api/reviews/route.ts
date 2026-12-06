
import { NextResponse } from "next/server";
import { z } from "zod";
import { clientIp, rateLimit } from "@/lib/auth";
import { serviceClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const Body = z.object({
  author: z.string().trim().min(2, "Ism kamida 2 ta harf bo‘lishi kerak").max(80),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(3, "Fikr kamida 3 ta belgidan iborat bo‘lishi kerak").max(600),
});

export async function POST(req: Request) {
  try {
    // Spamdan himoya
    if (!rateLimit(`review:${clientIp(req)}`, 3, 60 * 60_000)) {
      return NextResponse.json(
        { error: "Juda ko‘p fikr yuborildi. Bir soatdan keyin urinib ko‘ring." },
        { status: 429 }
      );
    }

    // Kelgan ma’lumotlarni tekshirish
    const body = await req.json().catch(() => null);
    const parsed = Body.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Ism, baho yoki fikr noto‘g‘ri kiritilgan." },
        { status: 400 }
      );
    }

    // Supabase bazasiga saqlash
    const supabase = serviceClient();

    const { data, error } = await supabase
      .from("reviews")
      .insert({
        author: parsed.data.author,
        rating: parsed.data.rating,
        comment: parsed.data.comment,
        is_approved: false,
      })
      .select("id")
      .single();

    if (error) {
      console.error("REVIEW DATABASE ERROR:", error);

      return NextResponse.json(
        { error: "Fikrni bazaga saqlashda xatolik yuz berdi." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: "Fikringiz muvaffaqiyatli yuborildi!",
      id: data.id,
    });

  } catch (error) {
    console.error("REVIEW API ERROR:", error);

    return NextResponse.json(
      { error: "Serverda xatolik yuz berdi. Qayta urinib ko‘ring." },
      { status: 500 }
    );
  }
}
