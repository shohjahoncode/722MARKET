
import { NextResponse } from "next/server";
import { z } from "zod";
import { guard } from "@/lib/auth";
import { serviceClient } from "@/lib/supabase";
import { ORDER_STATUSES } from "@/lib/format";
import { syncTelegramMessage } from "@/lib/telegram";

export const dynamic = "force-dynamic";

// BUYURTMALARNI YUKLASH
export async function GET(req: Request) {
  try {
    const g = await guard(req);
    if (g instanceof NextResponse) return g;

    const sp = new URL(req.url).searchParams;
    const db = serviceClient();

    let q = db
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);

    const status = sp.get("status");

    if (
      status &&
      (ORDER_STATUSES as readonly string[]).includes(status)
    ) {
      q = q.eq("status", status);
    }

    const from = sp.get("from");
    const to = sp.get("to");

    if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) {
      q = q.gte("created_at", `${from}T00:00:00+05:00`);
    }

    if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) {
      q = q.lte("created_at", `${to}T23:59:59+05:00`);
    }

    const { data, error } = await q;

    if (error) {
      console.error("ORDERS API ERROR:", error);

      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    console.log("ORDERS FOUND:", data?.length ?? 0);

    return NextResponse.json({
      orders: data ?? [],
      count: data?.length ?? 0
    });

  } catch (error) {
    console.error("ORDERS GET ERROR:", error);

    return NextResponse.json(
      { error: "Buyurtmalarni yuklashda server xatosi yuz berdi." },
      { status: 500 }
    );
  }
}

const Body = z.object({
  id: z.string().uuid(),
  status: z.enum(ORDER_STATUSES)
});

// BUYURTMA HOLATINI O'ZGARTIRISH
export async function PATCH(req: Request) {
  const g = await guard(req);
  if (g instanceof NextResponse) return g;

  const parsed = Body.safeParse(
    await req.json().catch(() => null)
  );

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Ma’lumot noto‘g‘ri" },
      { status: 400 }
    );
  }

  const { error } = await serviceClient().rpc(
    "set_order_status",
    {
      p_order: parsed.data.id,
      p_status: parsed.data.status
    }
  );

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 400 }
    );
  }

  const synced = await syncTelegramMessage(parsed.data.id);

  return NextResponse.json({
    ok: true,
    telegram_synced: synced
  });
}
