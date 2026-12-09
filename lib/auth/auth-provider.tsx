"use client";

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { ApiError } from "@/lib/api/client";
import { authApi, type AuthResult, type User } from "@/lib/api/auth";
import { tokenStore } from "./token-store";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  /** Store a session returned by login, register or Google sign-in. */
  signIn: (result: AuthResult) => void;
  signOut: () => Promise<void>;
  /** Re-fetch the current user, e.g. after verifying an email. */
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** The user resolved for a given token; `user: null` means the lookup failed. */
interface Session {
  token: string;
  user: User | null;
}

const getServerToken = () => null;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const token = useSyncExternalStore(tokenStore.subscribe, tokenStore.get, getServerToken);
  const [session, setSession] = useState<Session | null>(null);

  // A session only counts if it belongs to the token currently stored.
  const current = session && session.token === token ? session : null;
  const user = current?.user ?? null;
  const status: AuthStatus = !token
    ? "unauthenticated"
    : !current
      ? "loading"
      : user
        ? "authenticated"
        : "unauthenticated";

  const sessionToken = session?.token;

  // Resolve the user for a token found in storage (page load, another tab).
  useEffect(() => {
    if (!token || sessionToken === token) return;

    const controller = new AbortController();
    authApi
      .me(controller.signal)
      .then((me) => setSession({ token, user: me }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        if (error instanceof ApiError && [401, 403, 404].includes(error.status)) {
          tokenStore.clear();
        }
        setSession({ token, user: null });
      });

    return () => controller.abort();
  }, [token, sessionToken]);

  const signIn = useCallback((result: AuthResult) => {
    setSession({ token: result.accessToken, user: result.user });
    tokenStore.set(result.accessToken);
  }, []);

  const signOut = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Revoking server-side is best effort; the local session ends regardless.
    } finally {
      tokenStore.clear();
      setSession(null);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const currentToken = tokenStore.get();
    if (!currentToken) return;
    const me = await authApi.me();
    setSession({ token: currentToken, user: me });
  }, []);

  const value = useMemo(
    () => ({ status, user, signIn, signOut, refreshUser }),
    [status, user, signIn, signOut, refreshUser],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthContextValue {
  const context = use(AuthContext);
  if (!context) throw new Error("useAuth must be used within <AuthProvider>");
  return context;
}
