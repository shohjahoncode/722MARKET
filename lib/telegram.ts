import { serviceClient } from "./supabase";
import { money, num, STATUS_LABEL, type OrderStatus } from "./format";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** callback_data qisqa kodlar (Telegram limiti 64 bayt) */
export const CODE_TO_STATUS: Record<string, OrderStatus> = {
  acc: "accepted", can: "cancelled", prep: "preparing", del: "delivering", done: "delivered",
};

type TgResult = { ok: boolean; result?: any; error?: string };

export async function tg(method: string, body: Record<string, unknown>): Promise<TgResult> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return { ok: false, error: "TELEGRAM_BOT_TOKEN sozlanmagan" };
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) return { ok: false, error: `${r.status} ${j.description ?? "Telegram xatosi"}` };
    return { ok: true, result: j.result };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? "Tarmoq xatosi" };
  }
}

const keyboard = (orderId: string, status: OrderStatus) => {
  if (status === "delivered" || status === "cancelled") return { inline_keyboard: [] };
  const btn = (text: string, code: string) => ({ text, callback_data: `s:${orderId}:${code}` });
  return {
    inline_keyboard: [
      [btn("✅ Qabul qilish", "acc"), btn("❌ Bekor qilish", "can")],
      [btn("👨‍🍳 Tayyorlanmoqda", "prep"), btn("🚚 Yetkazilmoqda", "del")],
      [btn("🏁 Yetkazib berildi", "done")],
    ],
  };
};

async function buildText(orderId: string) {
  const db = serviceClient();
  const { data: o } = await db.from("orders").select("*, order_items(*)").eq("id", orderId).single();
  if (!o) throw new Error("Buyurtma topilmadi");
  const items = (o.order_items as any[]).map((i) => `- ${esc(i.name)} — ${num(i.quantity)} ${esc(i.unit)}`).join("\n");
  const text =
    `🛒 <b>YANGI BUYURTMA — 722 MARKET</b>\n\n` +
    `📦 Buyurtma: <b>#${o.order_no}</b>\n` +
    `📌 Holat: <b>${STATUS_LABEL[o.status as OrderStatus]}</b>\n\n` +
    `👤 Mijoz: ${esc(o.customer_name)}\n📞 Telefon: ${esc(o.phone)}\n📍 Manzil: ${esc(o.address)}\n` +
    (o.note ? `📝 Izoh: ${esc(o.note)}\n` : "") +
    `\n🛍 <b>MAHSULOTLAR:</b>\n${items}\n\n` +
    `💰 Mahsulotlar: ${money(o.subtotal)}\n🚚 Yetkazib berish: ${money(o.delivery_fee)}\n💳 To‘lov: ${esc(o.payment_method)}\n\n` +
    `💵 <b>JAMI: ${money(o.total)}</b>`;
  return { text, order: o };
}

async function log(orderId: string | null, kind: string, ok: boolean, error?: string) {
  await serviceClient().from("notification_logs").insert({ order_id: orderId, kind, ok, error: error ?? null });
}

/** Yangi buyurtma haqida xabar. Natija bazaga yoziladi; yolg‘on "muvaffaqiyat" yo‘q. */
export async function sendOrderNotification(orderId: string): Promise<boolean> {
  try {
    const { text, order } = await buildText(orderId);
    const chat = process.env.TELEGRAM_CHAT_ID;
    if (!chat) { await log(orderId, "telegram_new", false, "TELEGRAM_CHAT_ID sozlanmagan"); return false; }
    const r = await tg("sendMessage", {
      chat_id: chat, text, parse_mode: "HTML", reply_markup: keyboard(orderId, order.status),
    });
    if (!r.ok) { await log(orderId, "telegram_new", false, r.error); return false; }
    await serviceClient().from("orders").update({ telegram_message_id: r.result.message_id }).eq("id", orderId);
    await log(orderId, "telegram_new", true);
    return true;
  } catch (e: any) {
    await log(orderId, "telegram_new", false, e?.message);
    return false;
  }
}

/** Holat o‘zgargach Telegram xabarini yangilaydi (agar xabar mavjud bo‘lsa). */
export async function syncTelegramMessage(orderId: string, chatId?: string | number, messageId?: number): Promise<boolean> {
  try {
    const { text, order } = await buildText(orderId);
    const chat = chatId ?? process.env.TELEGRAM_CHAT_ID;
    const mid = messageId ?? order.telegram_message_id;
    if (!chat || !mid) return false; // Telegram xabari hech qachon yuborilmagan
    const r = await tg("editMessageText", {
      chat_id: chat, message_id: mid, text, parse_mode: "HTML", reply_markup: keyboard(orderId, order.status),
    });
    // "message is not modified" xato emas
    if (!r.ok && !/not modified/i.test(r.error ?? "")) { await log(orderId, "telegram_sync", false, r.error); return false; }
    return true;
  } catch (e: any) {
    await log(orderId, "telegram_sync", false, e?.message);
    return false;
  }
}
