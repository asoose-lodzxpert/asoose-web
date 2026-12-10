import type { Metadata } from "next";
import { Suspense } from "react";
import { StayDetailView } from "@/components/stays/StayDetailView";
import { PageSpinner } from "@/components/ui/Spinner";

export const metadata: Metadata = { title: "Stay" };

export default function StayPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <StayDetailView />
    </Suspense>
  );
}
