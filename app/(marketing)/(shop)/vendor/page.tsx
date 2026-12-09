import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSpinner } from "@/components/ui/Spinner";
import { StoreView } from "@/components/shop/StoreView";

export const metadata: Metadata = { title: "Store" };

export default function StorePage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <StoreView />
    </Suspense>
  );
}
