import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { SendParcelView } from "@/components/delivery/SendParcelView";

export const metadata: Metadata = {
  title: "Send a package",
  description: "Book a rider to pick up and deliver a package anywhere in your city.",
};

export default function SendPage() {
  return (
    <RequireAuth>
      <SendParcelView />
    </RequireAuth>
  );
}
