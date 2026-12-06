import { CrudPage } from "@/components/admin/CrudPage";
export default function Page() {
  return (<div className="space-y-4"><p className="card p-4 text-sm text-slate-600">Bu yerdagi faol aksiyalar bosh sahifadagi katta bannerlarda va “Chegirmalar” sahifasida ko‘rinadi. Mahsulotga chegirma berish uchun “Mahsulotlar” bo‘limida <b>Chegirma (%)</b> maydonini to‘ldiring.</p><CrudPage table="promotions" addLabel="Aksiya qo‘shish" /></div>);
}
