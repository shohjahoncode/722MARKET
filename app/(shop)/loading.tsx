import { ProductGridSkeleton } from "@/components/ProductCard";

export default function Loading() {
  return (
    <div className="container-x py-8" aria-busy="true" aria-label="Yuklanmoqda">
      <div className="skeleton mb-6 h-56 w-full sm:h-80" />
      <div className="skeleton mb-5 h-8 w-56" />
      <ProductGridSkeleton />
    </div>
  );
}
