import { CrudPage } from "@/components/admin/CrudPage";
export default function Page() {
  return (<div className="space-y-4"><p className="card p-4 text-sm text-slate-600">Bu yerda xodimlar ro‘yxati va oyliklari yuritiladi. Admin panelga kirish huquqi esa xavfsizlik uchun faqat <code>npm run create-admin</code> yoki Supabase Auth orqali beriladi.</p><CrudPage table="staff" /></div>);
}
