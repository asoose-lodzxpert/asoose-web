import type { Metadata } from "next";
import { Suspense } from "react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { StayBookingView } from "@/components/stays/StayBookingView";
import { PageSpinner } from "@/components/ui/Spinner";

export const metadata: Metadata = { title: "Your booking", robots: { index: false } };

export default function StayBookingPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <RequireAuth>
        <StayBookingView />
      </RequireAuth>
    </Suspense>
  );
}
