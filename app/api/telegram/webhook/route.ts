
import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { serviceClient } from "@/lib/supabase";
import { CODE_TO_STATUS, syncTelegramMessage, tg } from "@/lib/telegram";
import { STATUS_LABEL } from "@/lib/format";

export const dynamic = "force-dynamic";

const safeEq = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

export async function POST(req: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const got = req.headers.get("x-telegram-bot-api-secret-token") ?? "";

  if (!secret || !safeEq(got, secret)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const update = await req.json().catch(() => null);
  const cb = update?.callback_query;

  if (!cb) return NextResponse.json({ ok: true });

  const allowedChat = String(process.env.TELEGRAM_CHAT_ID ?? "");
  const chatId = String(cb.message?.chat?.id ?? "");
  const fromId = String(cb.from?.id ?? "");

  if (!allowedChat || chatId !== allowedChat || !fromId) {
    await tg("answerCallbackQuery", {
      callback_query_id: cb.id,
      text: "Ruxsat yo‘q",
      show_alert: true,
    });
    return NextResponse.json({ ok: true });
  }

  const m = /^s:([0-9a-f-]{36}):(\w+)$/.exec(cb.data ?? "");
  const status = m ? CODE_TO_STATUS[m[2]] : undefined;

  if (!m || !status) {
    await tg("answerCallbackQuery", {
      callback_query_id: cb.id,
      text: "Noto‘g‘ri tugma",
    });
    return NextResponse.json({ ok: true });
  }

  const db = serviceClient();

  const { error } = await db.rpc("set_order_status", {
    p_order: m[1],
    p_status: status,
  });

  if (error) {
    await db.from("notification_logs").insert({
      order_id: m[1],
      kind: "telegram_callback",
      ok: false,
      error: error.message,
    });

    await tg("answerCallbackQuery", {
      callback_query_id: cb.id,
      text: "Buyurtma holatini o‘zgartirib bo‘lmadi",
      show_alert: true,
    });

    return NextResponse.json({ ok: true });
  }

  await syncTelegramMessage(m[1], chatId, cb.message?.message_id);

  await tg("answerCallbackQuery", {
    callback_query_id: cb.id,
    text: `Holat: ${STATUS_LABEL[status]}`,
  });

  return NextResponse.json({ ok: true });
}
