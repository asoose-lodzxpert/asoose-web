"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";

/**
 * In-app page history, so a back button can tell "go back to the previous page
 * on this site" from "the visitor landed here from a shared link or a search
 * engine", where browser back would leave the site.
 */
const stack: string[] = [];

/** True when the previous history entry is a page on this site. */
export function canGoBackInApp() {
  return stack.length > 1;
}

function Tracker() {
  const pathname = usePathname();
  const search = useSearchParams().toString();

  useEffect(() => {
    const url = search ? `${pathname}?${search}` : pathname;
    if (stack.at(-1) === url) return;
    // Arriving at the page before this one means the visitor went back.
    if (stack.at(-2) === url) stack.pop();
    else stack.push(url);
  }, [pathname, search]);

  return null;
}

/** Mount once near the root. Reads search params, so it sits in its own Suspense boundary. */
export function NavigationHistory() {
  return (
    <Suspense fallback={null}>
      <Tracker />
    </Suspense>
  );
}
