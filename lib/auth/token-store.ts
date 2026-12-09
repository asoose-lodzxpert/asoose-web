/**
 * Access-token storage, shaped for `useSyncExternalStore`.
 *
 * The API lives on another origin and this site is static, so an httpOnly
 * cookie isn't available; the token is kept in localStorage. An in-memory copy
 * keeps the session working for the current tab when storage is blocked
 * (private mode, disabled site data).
 */

const STORAGE_KEY = "asoose.accessToken";

let cached: string | null | undefined;
const listeners = new Set<() => void>();

function readStorage(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStorage(token: string | null) {
  try {
    if (token) window.localStorage.setItem(STORAGE_KEY, token);
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage unavailable: the in-memory copy still serves this tab.
  }
}

function update(token: string | null) {
  cached = token;
  writeStorage(token);
  listeners.forEach((listener) => listener());
}

export const tokenStore = {
  get(): string | null {
    if (typeof window === "undefined") return null;
    if (cached === undefined) cached = readStorage();
    return cached;
  },

  set(token: string) {
    update(token);
  },

  clear() {
    update(null);
  },

  /** Notify on changes from this tab and, via the storage event, from other tabs. */
  subscribe(listener: () => void): () => void {
    listeners.add(listener);

    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY && event.key !== null) return;
      cached = event.newValue;
      listener();
    };
    window.addEventListener("storage", onStorage);

    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  },
};
