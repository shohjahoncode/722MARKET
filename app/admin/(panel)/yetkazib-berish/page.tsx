import Link from "next/link";
import { CrudPage } from "@/components/admin/CrudPage";
export default function Page() {
  return (<div className="space-y-4"><p className="card p-4 text-sm text-slate-600">Asosiy yetkazib berish narxi va bepul yetkazib berish chegarasi <Link className="font-semibold text-brand-600 underline" href="/admin/sozlamalar">Sozlamalar</Link> bo‘limida o‘rnatiladi. Quyida hududlar bo‘yicha ma’lumot yuritiladi.</p><CrudPage table="delivery_zones" addLabel="Hudud qo‘shish" /></div>);
}
