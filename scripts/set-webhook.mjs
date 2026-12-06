// Telegram webhook'ni ro‘yxatdan o‘tkazadi (deploydan keyin bir marta).  npm run set-webhook
const { TELEGRAM_BOT_TOKEN: token, TELEGRAM_WEBHOOK_SECRET: secret, NEXT_PUBLIC_SITE_URL: site } = process.env;
if (!token || !secret || !site) {
  console.error("TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET va NEXT_PUBLIC_SITE_URL kerak.");
  process.exit(1);
}
const r = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    url: `${site.replace(/\/$/, "")}/api/telegram/webhook`,
    secret_token: secret,
    allowed_updates: ["callback_query"],
    drop_pending_updates: true,
  }),
});
console.log(await r.json());
