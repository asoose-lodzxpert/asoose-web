import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { DeliveriesList } from "@/components/delivery/DeliveriesList";

export const metadata: Metadata = { title: "My deliveries", robots: { index: false } };

export default function DeliveriesPage() {
  return (
    <RequireAuth>
      <DeliveriesList />
    </RequireAuth>
  );
}
