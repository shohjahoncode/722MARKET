# 722 MARKET — onlayn supermarket (Xonqa, Xorazm)

Next.js 14 (App Router) · TypeScript · Tailwind CSS · Supabase (PostgreSQL, Auth, Storage) · Telegram bot.
Butun mijozlar sayti va admin panel o‘zbek tilida, narxlar so‘mda. Rasmiy logotip: `public/logo.png`, favicon: `app/icon.png`.

> **Muhim:** bu loyiha yozilgan muhitda `npm install` va ishga tushirish imkoni bo‘lmagan. Kod sintaksis jihatdan tekshirilgan,
> lekin birinchi ishga tushirishda (`npm run dev` / `npm run build`) kichik xatolar chiqishi mumkin. Pastdagi “Sinov ro‘yxati”ni albatta bajaring.

## 1. O‘rnatish

```bash
npm install
cp .env.example .env.local     # keyin qiymatlarni to‘ldiring
npm run dev
```

## 2. Supabase

1. https://supabase.com da yangi loyiha yarating.
2. **SQL Editor** da `supabase/schema.sql` ni to‘liq ishga tushiring, so‘ng `supabase/seed.sql` ni.
3. **Authentication → Sign In / Providers → Email**: **“Allow new users to sign up” ni O‘CHIRING** (ochiq ro‘yxatdan o‘tish bo‘lmasin). “Confirm email” yoqilgan bo‘lsin.
4. **Authentication → Sessions** (yoki JWT settings): JWT expiry ni 3600 s (1 soat) qoldiring; imkon bo‘lsa inactivity timeout / time-box qo‘ying.
5. **Project Settings → API** dan kalitlarni oling va `.env.local` ga yozing:
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
   `service_role` kaliti **faqat serverda** ishlatiladi; uni hech qachon GitHub'ga, chatga yoki `NEXT_PUBLIC_` o‘zgaruvchisiga yozmang.

## 3. Birinchi administratorni o‘zingiz yaratish (xavfsiz)

Kodda hech qanday tayyor login/parol yo‘q. Admin hisobini **faqat siz** o‘z kompyuteringizda yaratasiz:

1. `.env.local` ga vaqtincha yozing (kuchli parol, kamida 12 belgi):
   ```
   ADMIN_EMAIL=sizning@emailingiz.uz
   ADMIN_PASSWORD=o‘zingiz o‘ylab topgan uzun parol
   ADMIN_USERNAME=admin722        # ixtiyoriy: shu nom bilan ham kirish mumkin
   ADMIN_FULL_NAME=Ismingiz
   ```
2. `npm run create-admin`
3. Muvaffaqiyatli bo‘lgach, **`ADMIN_PASSWORD` qatorini `.env.local` dan o‘chiring.** (`.env.local` Git'ga tushmaydi.)
4. `/admin/login` sahifasiga kiring. Parolni keyin Supabase → Authentication → Users orqali almashtirish mumkin.

Qo‘shimcha administrator kerak bo‘lsa, shu jarayonni yangi email bilan takrorlang.

## 4. Telegram bot (@market722_orders_bot)

1. `.env.local`: `TELEGRAM_BOT_TOKEN` (BotFather bergan token — faqat shu yerga), `TELEGRAM_CHAT_ID=1890673262`,
   `TELEGRAM_WEBHOOK_SECRET` (uzun tasodifiy qator: harf, raqam, `_` va `-`).
2. Telegram'da botga kirib **/start** bosing (aks holda bot sizga yozolmaydi).
3. Sayt deploy qilingach (`NEXT_PUBLIC_SITE_URL` to‘g‘ri bo‘lsin, HTTPS): `npm run set-webhook`.
4. Test buyurtma bering — xabar va tugmalar keladi. Tugma bosilsa buyurtma holati bazada va admin panelda yangilanadi;
   admin panelda holat o‘zgarsa, Telegram xabari ham yangilanadi.
5. Telegram xatolari **Admin → Bildirishnomalar → Telegram jurnali** da ko‘rinadi, muvaffaqiyatsiz xabarni qayta yuborish mumkin.

Tugmalarni faqat `TELEGRAM_CHAT_ID` egasi bosa oladi, webhook esa maxfiy header bilan himoyalangan.

## 5. Deploy (Vercel)

GitHub'ga yuklang (`.env*` fayllar `.gitignore` da), Vercel'da import qiling va `.env.example` dagi barcha o‘zgaruvchilarni
**Settings → Environment Variables** ga kiriting (`ADMIN_*` kerak emas). Domen ulangach `NEXT_PUBLIC_SITE_URL` ni yangilab, `npm run set-webhook` ni qayta ishga tushiring.

## 6. Xavfsizlik tuzilmasi

- `/admin/*` va `/api/admin/*` **middleware** da Supabase sessiyasi + `profiles.role = 'admin'` orqali tekshiriladi; admin layout va har bir admin API yana serverda qayta tekshiradi.
- Ro‘yxatdan o‘tish yo‘q; `profiles` jadvaliga foydalanuvchi yoza olmaydi (o‘zini admin qila olmaydi).
- Kirish: parol Supabase Auth'da hash qilinadi; 15 daqiqada 5 ta xato urinishdan so‘ng IP va login bo‘yicha bloklanadi (`login_attempts` jadvali); xato xabari umumiy.
- Cookie: `httpOnly`, `sameSite=lax`, productionda `secure`. O‘zgartiruvchi admin so‘rovlarida `Origin` tekshiriladi (CSRF).
- RLS barcha jadvallarda yoqilgan; ochiq faqat faol mahsulot/kategoriya/aksiya/tasdiqlangan fikr/sozlamalar o‘qiladi. Buyurtmalar va mijozlar faqat server (service_role) orqali.
- Buyurtma narxlari **bazada** hisoblanadi (`create_order`), brauzerdan kelgan narxga ishonilmaydi. Ombor qoldig‘i buyurtma “Qabul qilindi” bo‘lganda kamayadi, bekor qilinsa qaytariladi (`set_order_status`).
- Xavfsizlik sarlavhalari `next.config.mjs` da.

## 7. Hisob-kitob qoidalari

Tushum = bekor qilinmagan buyurtmalar jami (yetkazib berish bilan); tannarx = mahsulotdagi `cost_price` (buyurtma vaqtida saqlanadi);
sof foyda = tushum − tannarx − xarajatlar. Eksport: Excel (CSV, UTF-8) va brauzer orqali PDF (“PDF / Chop etish”).

## 8. Rasmlar

Mahsulot va kategoriya rasmlari admin paneldan yuklanadi (Supabase Storage, `media` bucket). Rasm yuklanmagan mahsulotda logotipli neytral
zaxira ko‘rinadi. Haqiqiy mahsulot fotosuratlarini (o‘zingiz suratga olgan yoki ta’minotchidan olingan) yuklang.

## 9. Sinov ro‘yxati (birinchi ishga tushirishda)

1. Bosh sahifa ochiladi, logotip header/footer/mobil menyuda va tabda (favicon) ko‘rinadi.
2. Admin → Mahsulotlar: kategoriya tanlab, rasm bilan mahsulot qo‘shing → saytda darhol ko‘rinadi.
3. Savat → Buyurtma berish → raqam (#722001…) chiqadi, Telegram'ga xabar keladi.
4. Telegram tugmalari va admin paneldagi holat tanlovi bir-birini yangilaydi; “Qabul qilindi” da ombor qoldig‘i kamayadi.
5. Adminsiz: `/admin`, `/api/admin/orders` → login'ga yo‘naltiradi / 401 qaytaradi.
6. Telefonda (390px) savat, buyurtma va menyuni tekshiring.
