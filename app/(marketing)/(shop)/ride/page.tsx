import type { Metadata } from "next";
import { Suspense } from "react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { BookRideView } from "@/components/rides/BookRideView";
import { PageSpinner } from "@/components/ui/Spinner";

export const metadata: Metadata = {
  title: "Book a ride",
  description: "Book an Asoose ride anywhere in your city, now or for later.",
};

export default function RidePage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <RequireAuth>
        <BookRideView />
      </RequireAuth>
    </Suspense>
  );
}
