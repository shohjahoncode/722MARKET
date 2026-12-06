import { CartProvider } from "@/components/CartProvider";
import { Header, MobileNav } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { getCategories, getSettings } from "@/lib/catalog";

export const dynamic = "force-dynamic"; // admin o‘zgartirishi darhol saytda ko‘rinsin

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [settings, categories] = await Promise.all([getSettings(), getCategories()]);
  const cfg = {
    deliveryFee: Number(settings.delivery_fee || 0),
    freeFrom: Number(settings.free_delivery_from || 0),
    paymentMethods: (settings.payment_methods || "Naqd pul").split("\n").map((s) => s.trim()).filter(Boolean),
  };
  return (
    <CartProvider cfg={cfg}>
      <Header categories={categories} phone={settings.phone ?? ""} workHours={settings.work_hours ?? ""} />
      <main className="min-h-[60vh] pb-24 lg:pb-0">{children}</main>
      <Footer s={settings} categories={categories} />
      <MobileNav />
    </CartProvider>
  );
}
