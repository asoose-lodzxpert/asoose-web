import type { Metadata } from "next";
import { Suspense } from "react";
import { DetailSkeleton, DishDetailView } from "@/components/shop/DishDetailView";

export const metadata: Metadata = { title: "Dish" };

export default function DishPage() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <DishDetailView />
    </Suspense>
  );
}
