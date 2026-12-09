import type { Metadata } from "next";
import { Suspense } from "react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { DeliveryView } from "@/components/delivery/DeliveryView";
import { PageSpinner } from "@/components/ui/Spinner";

export const metadata: Metadata = { title: "Your delivery", robots: { index: false } };

export default function DeliveryPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <RequireAuth>
        <DeliveryView />
      </RequireAuth>
    </Suspense>
  );
}
