import type { Metadata } from "next";
import { Suspense } from "react";
import { DetailSkeleton } from "@/components/shop/DishDetailView";
import { ProductDetailView } from "@/components/shop/ProductDetailView";

export const metadata: Metadata = { title: "Product" };

export default function ProductPage() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <ProductDetailView />
    </Suspense>
  );
}
