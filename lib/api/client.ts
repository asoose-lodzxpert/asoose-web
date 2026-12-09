import { config } from "@/lib/config";
import { tokenStore } from "@/lib/auth/token-store";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    /** Machine-readable reason, e.g. "FARE_CHANGED". */
    readonly code?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export type QueryParams = Record<string, string | number | boolean | null | undefined>;

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  /** Appended as a query string; null and undefined values are skipped. */
  query?: QueryParams;
  /** Attach the stored access token as a Bearer header. */
  auth?: boolean;
  signal?: AbortSignal;
  /** API version prefix; most routes are v1, multi-parcel deliveries are v2. */
  version?: "v1" | "v2";
}

/** Shape of every backend response: `{ success, message, data }`. Fastify's own errors add `code`. */
interface Envelope {
  success?: boolean;
  message?: string;
  code?: string;
  data?: unknown;
}

const NETWORK_ERROR = "We couldn't reach Asoose. Check your connection and try again.";

function errorMessage(payload: Envelope | null, status: number): string {
  if (status === 429) return "Too many attempts. Please wait a few minutes and try again.";
  if (status >= 500) return "Something went wrong on our end. Please try again shortly.";
  // Schema validation failures carry technical text such as "body/phone must match pattern".
  if (payload?.code === "FST_ERR_VALIDATION") {
    return "Some of your details look invalid. Please check them and try again.";
  }
  return payload?.message || "Something went wrong. Please try again.";
}

/** Call the Asoose API and return the unwrapped `data` field. Throws `ApiError` on failure. */
export async function apiRequest<T>(
  path: string,
  { method = "GET", body, query, auth = false, signal, version = "v1" }: RequestOptions = {},
): Promise<T> {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== null && value !== undefined && value !== "") search.set(key, String(value));
  }
  const queryString = search.size ? `?${search}` : "";

  const headers: Record<string, string> = { Accept: "application/json" };
  // Fastify rejects an empty body sent as JSON, so only set the type when there is one.
  if (body !== undefined) headers["Content-Type"] = "application/json";

  if (auth) {
    const token = tokenStore.get();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${config.apiBaseUrl}/api/${version}${path}${queryString}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError(NETWORK_ERROR, 0);
  }

  const payload = (await response.json().catch(() => null)) as Envelope | null;

  if (!response.ok || payload?.success === false) {
    throw new ApiError(errorMessage(payload, response.status), response.status, payload?.code);
  }

  return payload?.data as T;
}

/** Turn anything thrown during a request into a message safe to show a user. */
export function toErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return "Something went wrong. Please try again.";
}
