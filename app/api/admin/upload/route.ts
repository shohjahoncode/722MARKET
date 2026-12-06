import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { serviceClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export async function POST(req: Request) {
  const g = await guard(req); if (g instanceof NextResponse) return g;
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Fayl yo‘q" }, { status: 400 });
  const ext = TYPES[file.type];
  if (!ext) return NextResponse.json({ error: "Faqat JPG, PNG yoki WEBP" }, { status: 400 });
  if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: "Rasm 5 MB dan oshmasin" }, { status: 400 });

  const path = `${new Date().getFullYear()}/${crypto.randomUUID()}.${ext}`;
  const db = serviceClient();
  const { error } = await db.storage.from("media").upload(path, await file.arrayBuffer(), { contentType: file.type, upsert: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ url: db.storage.from("media").getPublicUrl(path).data.publicUrl });
}
