import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { RidesList } from "@/components/rides/RidesList";

export const metadata: Metadata = { title: "My rides", robots: { index: false } };

export default function RidesPage() {
  return (
    <RequireAuth>
      <RidesList />
    </RequireAuth>
  );
}
