import type { Metadata } from "next";
import { Suspense } from "react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { RideView } from "@/components/rides/RideView";
import { PageSpinner } from "@/components/ui/Spinner";

export const metadata: Metadata = { title: "Your ride", robots: { index: false } };

export default function RideTripPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <RequireAuth>
        <RideView />
      </RequireAuth>
    </Suspense>
  );
}
