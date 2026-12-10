import type { Metadata } from "next";
import { Suspense } from "react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { StayCheckoutView } from "@/components/stays/StayCheckoutView";
import { PageSpinner } from "@/components/ui/Spinner";

export const metadata: Metadata = { title: "Confirm booking", robots: { index: false } };

export default function StayCheckoutPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <RequireAuth>
        <StayCheckoutView />
      </RequireAuth>
    </Suspense>
  );
}
