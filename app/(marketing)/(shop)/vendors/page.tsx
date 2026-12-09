import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSpinner } from "@/components/ui/Spinner";
import { StoresView } from "@/components/shop/StoresView";

export const metadata: Metadata = { title: "Places near you" };

export default function StoresPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <StoresView />
    </Suspense>
  );
}
