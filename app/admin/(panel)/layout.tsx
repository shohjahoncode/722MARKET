import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getAdmin } from "@/lib/auth";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Boshqaruv paneli", robots: { index: false, follow: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  // Middleware'dan tashqari, serverda yana bir bor tekshiriladi (ikki qatlamli himoya)
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return <AdminShell name={admin.name ?? "Administrator"} email={admin.email ?? ""}>{children}</AdminShell>;
}
