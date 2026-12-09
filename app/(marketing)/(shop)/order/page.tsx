import type { Metadata } from "next";
import { Suspense } from "react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { PageSpinner } from "@/components/ui/Spinner";
import { OrderView } from "@/components/orders/OrderView";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

export default function OrderPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <RequireAuth>
        <OrderView />
      </RequireAuth>
    </Suspense>
  );
}
