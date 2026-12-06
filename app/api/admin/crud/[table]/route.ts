import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { serviceClient } from "@/lib/supabase";
import { TABLES, type Field } from "@/lib/admin-schema";
import { slugify } from "@/lib/format";

export const dynamic = "force-dynamic";

/** Faqat tavsiflangan ustunlar o‘tadi; turlar tekshiriladi. */
function parse(fields: Field[], body: Record<string, unknown>, partial: boolean) {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    if (!(f.key in body)) {
      if (!partial && f.required && f.type !== "checkbox") throw new Error(`“${f.label}” majburiy`);
      continue;
    }
    let v = body[f.key] as any;
    switch (f.type) {
      case "number": {
        if (v === "" || v === null) { if (f.required) throw new Error(`“${f.label}” majburiy`); v = 0; break; }
        v = Number(v);
        if (!Number.isFinite(v) || v < 0) throw new Error(`“${f.label}” noto‘g‘ri son`);
        break;
      }
      case "checkbox": v = Boolean(v); break;
      case "ref": v = v ? String(v) : null; break;
      case "date": v = v ? String(v).slice(0, 10) : null; if (!v && f.required) throw new Error(`“${f.label}” majburiy`); break;
      case "select": v = v ? String(v) : null; if (v && !f.options?.some((o) => o.value === v)) throw new Error(`“${f.label}” noto‘g‘ri`); break;
      default: {
        v = v === null || v === undefined ? "" : String(v).trim().slice(0, 4000);
        if (!v && f.required) throw new Error(`“${f.label}” majburiy`);
        if (!v) v = null;
        if (f.type === "image" && v && !/^https:\/\/|^\//.test(v)) throw new Error("Rasm manzili noto‘g‘ri");
      }
    }
    out[f.key] = v;
  }
  return out;
}

function def(table: string) {
  const d = TABLES[table];
  if (!d) throw Object.assign(new Error("Noma’lum jadval"), { status: 404 });
  return d;
}

const fail = (e: any) => NextResponse.json({ error: e.message ?? "Xato" }, { status: e.status ?? 400 });

export async function GET(req: Request, { params }: { params: { table: string } }) {
  const g = await guard(req); if (g instanceof NextResponse) return g;
  try {
    const d = def(params.table);
    const { data, error } = await serviceClient().from(params.table).select("*").order(d.order, { ascending: !!d.asc }).limit(1000);
    if (error) throw error;
    return NextResponse.json({ rows: data });
  } catch (e) { return fail(e); }
}

export async function POST(req: Request, { params }: { params: { table: string } }) {
  const g = await guard(req); if (g instanceof NextResponse) return g;
  try {
    const d = def(params.table);
    const row = parse(d.fields, await req.json(), false);
    if (d.slugFrom) row.slug = `${slugify(String(row[d.slugFrom])) || "item"}-${Math.random().toString(36).slice(2, 6)}`;
    const { data, error } = await serviceClient().from(params.table).insert(row).select().single();
    if (error) throw error;
    return NextResponse.json({ row: data });
  } catch (e) { return fail(e); }
}

export async function PATCH(req: Request, { params }: { params: { table: string } }) {
  const g = await guard(req); if (g instanceof NextResponse) return g;
  try {
    const d = def(params.table);
    const { id, ...rest } = await req.json();
    if (!id) throw new Error("ID kerak");
    const row = parse(d.fields, rest, true);
    const { data, error } = await serviceClient().from(params.table).update(row).eq("id", id).select().single();
    if (error) throw error;
    return NextResponse.json({ row: data });
  } catch (e) { return fail(e); }
}

export async function DELETE(req: Request, { params }: { params: { table: string } }) {
  const g = await guard(req); if (g instanceof NextResponse) return g;
  try {
    def(params.table);
    const id = new URL(req.url).searchParams.get("id");
    if (!id) throw new Error("ID kerak");
    const { error } = await serviceClient().from(params.table).delete().eq("id", id);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (e) { return fail(e); }
}
