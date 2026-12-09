import { twMerge } from "tailwind-merge";

/**
 * Join class names, skipping falsy values. Conflicting Tailwind utilities
 * resolve to the last one, so a `className` prop reliably overrides a
 * component's defaults (e.g. `hidden` over a button's `inline-flex`).
 */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return twMerge(classes.filter(Boolean).join(" "));
}

/**
 * Accept a post-auth redirect target only if it is a same-site path,
 * so `?next=` can't be used as an open redirect.
 */
export function safeRedirectPath(value: string | null | undefined, fallback: string): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback;
  }
  return value;
}
