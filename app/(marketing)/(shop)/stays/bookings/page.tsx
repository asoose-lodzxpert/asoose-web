import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { StayBookingsList } from "@/components/stays/StayBookingsList";

export const metadata: Metadata = { title: "My stays", robots: { index: false } };

export default function StayBookingsPage() {
  return (
    <RequireAuth>
      <StayBookingsList />
    </RequireAuth>
  );
}
