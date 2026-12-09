"use client";

import { useCallback, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { AuthResult } from "@/lib/api/auth";
import { routes } from "@/lib/site";
import { safeRedirectPath } from "@/lib/utils";
import { useAuth } from "./auth-provider";

/**
 * For the login and signup pages.
 *
 * - Sends visitors who are already signed in on to `?next=` (or /account).
 * - `completeSignIn` stores a fresh session and navigates to the right place:
 *   unverified email-and-password users go to email verification first.
 *
 * The ref stops the "already signed in" redirect from racing the navigation
 * that `completeSignIn` starts itself.
 */
export function useAuthRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { status, signIn } = useAuth();
  const navigating = useRef(false);

  const next = safeRedirectPath(searchParams.get("next"), routes.account);

  useEffect(() => {
    if (status === "authenticated" && !navigating.current) {
      navigating.current = true;
      router.replace(next);
    }
  }, [status, next, router]);

  const completeSignIn = useCallback(
    (result: AuthResult) => {
      navigating.current = true;
      signIn(result);
      const destination = result.user.emailVerified
        ? next
        : `${routes.verifyEmail}?next=${encodeURIComponent(next)}`;
      router.replace(destination);
    },
    [next, router, signIn],
  );

  return { completeSignIn, next };
}
