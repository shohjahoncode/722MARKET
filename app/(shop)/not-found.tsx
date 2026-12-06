import { EmptyState } from "@/components/ProductCard";

export default function NotFound() {
  return <div className="container-x py-16"><EmptyState title="Sahifa topilmadi" text="Siz izlayotgan sahifa mavjud emas yoki o‘chirilgan." href="/" /></div>;
}
