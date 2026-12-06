import { ReportView } from "@/components/admin/ReportView";
import { CrudPage } from "@/components/admin/CrudPage";
export default function Page() {
  return (<div className="space-y-8"><ReportView /><div><h2 className="mb-3 text-lg font-extrabold">Xarajatlarni kiritish</h2><CrudPage table="expenses" addLabel="Xarajat qo‘shish" /></div></div>);
}
