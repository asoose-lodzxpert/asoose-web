/**
 * Public runtime configuration.
 *
 * This site is a static export, so every value here is inlined into the
 * browser bundle at build time. Only NEXT_PUBLIC_* variables may be read, and
 * nothing secret belongs in this file.
 */

const PLACEHOLDER = /^your-/i;

/** Treat unset, blank, and `your-…` template values as missing. */
function optional(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed && !PLACEHOLDER.test(trimmed) ? trimmed : undefined;
}

const defaultApiBaseUrl =
  process.env.NODE_ENV === "production" ? "https://api.asoose.ng" : "http://localhost:3000";

export const config = {
  /** Backend origin, without a trailing slash or the /api/v1 prefix. */
  apiBaseUrl: (optional(process.env.NEXT_PUBLIC_API_BASE_URL) ?? defaultApiBaseUrl).replace(
    /\/+$/,
    "",
  ),
  /** Google OAuth Web client ID. Google sign-in is hidden when unset. */
  googleClientId: optional(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID),
  /** Browser key for the address map, place search and geocoding. */
  googleMapsApiKey: optional(process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY),
} as const;
