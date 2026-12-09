import type { Metadata } from "next";
import { Suspense } from "react";
import { TrackView } from "@/components/delivery/TrackView";
import { PageSpinner } from "@/components/ui/Spinner";

export const metadata: Metadata = {
  title: "Track a delivery",
  description: "See where an Asoose package delivery is right now.",
  robots: { index: false },
};

export default function TrackPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <TrackView />
    </Suspense>
  );
}
