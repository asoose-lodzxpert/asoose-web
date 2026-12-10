import type { Metadata } from "next";
import { Suspense } from "react";
import { StaysView } from "@/components/stays/StaysView";
import { PageSpinner } from "@/components/ui/Spinner";

export const metadata: Metadata = {
  title: "Stays",
  description: "Book hotels and apartments across Nigeria with Asoose.",
};

export default function StaysPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <StaysView />
    </Suspense>
  );
}
