import { CrudPage } from "@/components/admin/CrudPage";
export default function Page() {
  return (<div className="space-y-4"><p className="card p-4 text-sm text-slate-600">Mijozlar qoldirgan fikrlar tasdiqlanmaguncha saytda ko‘rinmaydi. Tahrirlash orqali <b>“Saytda ko‘rinsin”</b> belgisini yoqing.</p><CrudPage table="reviews" addLabel="Fikr qo‘shish" /></div>);
}
