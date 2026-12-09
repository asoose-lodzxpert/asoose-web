"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/auth-provider";
import { routes } from "@/lib/site";
import { PageSpinner } from "@/components/ui/Spinner";

/**
 * Client-side gate for signed-in pages. This only hides the UI; the API
 * enforces access, since a static site has no server to check sessions.
 */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace(`${routes.login}?next=${encodeURIComponent(pathname)}`);
    }
  }, [status, pathname, router]);

  if (status !== "authenticated") return <PageSpinner />;
  return children;
}
