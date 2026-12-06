import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

/** Katalog uchun: anon kalit, RLS faqat ochiq ma’lumotni beradi. */
export const publicClient = () => createClient(URL, ANON, { auth: { persistSession: false } });

/** FAQAT server: RLS'ni chetlab o‘tadi. Faqat tekshiruvdan keyin ishlating. */
export const serviceClient = () => {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY sozlanmagan");
  return createClient(URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
};

/** Joriy foydalanuvchi sessiyasi (cookie orqali). */
export function sessionClient() {
  const store = cookies();
  return createServerClient(URL, ANON, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(list: { name: string; value: string; options: any }[]) {
        try {
          list.forEach(({ name, value, options }) =>
            store.set(name, value, { ...options, httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" })
          );
        } catch {
          /* Server Component ichida cookie yozib bo‘lmaydi — middleware yangilaydi */
        }
      },
    },
  });
}
