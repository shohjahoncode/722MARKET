// Birinchi administrator hisobini YARATADI. Parol kodda yozilmagan: faqat .env.local dan olinadi.
// Ishlatish:  npm run create-admin     (ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_USERNAME .env.local'da bo‘lishi kerak)
import { createClient } from "@supabase/supabase-js";

const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key, ADMIN_EMAIL: email,
  ADMIN_PASSWORD: password, ADMIN_USERNAME: username, ADMIN_FULL_NAME: fullName } = process.env;

if (!url || !key || !email || !password) {
  console.error("NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_EMAIL va ADMIN_PASSWORD kerak (.env.local).");
  process.exit(1);
}
if (password.length < 12) { console.error("Parol kamida 12 belgidan iborat bo‘lsin."); process.exit(1); }

const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
if (error) { console.error("Xato:", error.message); process.exit(1); }

const { error: e2 } = await db.from("profiles").upsert({
  id: data.user.id, role: "admin", username: (username || "").toLowerCase() || null, full_name: fullName || "Administrator",
});
if (e2) { console.error("Profil xatosi:", e2.message); process.exit(1); }

console.log(`Administrator yaratildi: ${email}`);
console.log("Endi .env.local ichidan ADMIN_PASSWORD qatorini o‘chiring.");
