import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { AccountOverview } from "@/components/account/AccountOverview";

export const metadata: Metadata = {
  title: "My account",
  robots: { index: false },
};

export default function AccountPage() {
  return (
    <RequireAuth>
      <AccountOverview />
    </RequireAuth>
  );
}
