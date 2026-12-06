import Link from "next/link";
import { SettingsForm } from "@/components/admin/SettingsForm";
export default function Page() {
  return (<div className="space-y-4"><p className="card max-w-2xl p-4 text-sm text-slate-600">Bosh sahifa bannerlari uchun <Link className="font-semibold text-brand-600 underline" href="/admin/aksiyalar">Aksiyalar</Link>, kategoriya rasmlari uchun <Link className="font-semibold text-brand-600 underline" href="/admin/kategoriyalar">Kategoriyalar</Link> bo‘limidan foydalaning.</p><SettingsForm group="content" /></div>);
}
