/**
 * Cart for signed-out visitors, kept in localStorage and shaped for
 * `useSyncExternalStore`. It is moved to the account's server cart on login.
 */

export type CartItemType = "dish" | "product";

export interface VendorRef {
  id: string;
  name: string;
  slug: string;
}

/** Everything needed to add an item from any card or detail page. */
export interface CartItemInput {
  type: CartItemType;
  id: string;
  name: string;
  image: string | null;
  price: number;
  store: VendorRef | null;
}

export interface GuestLine {
  type: CartItemType;
  itemId: string;
  name: string;
  image: string | null;
  unitPrice: number;
  quantity: number;
}

export interface GuestCart {
  vendor: VendorRef | null;
  lines: GuestLine[];
}

const STORAGE_KEY = "asoose.guestCart.v1";
export const EMPTY_GUEST_CART: GuestCart = { vendor: null, lines: [] };

let cached: GuestCart | undefined;
const listeners = new Set<() => void>();

function read(): GuestCart {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as GuestCart) : null;
    return parsed && Array.isArray(parsed.lines) ? parsed : EMPTY_GUEST_CART;
  } catch {
    return EMPTY_GUEST_CART;
  }
}

export const guestCartStore = {
  get(): GuestCart {
    if (typeof window === "undefined") return EMPTY_GUEST_CART;
    if (cached === undefined) cached = read();
    return cached;
  },

  set(cart: GuestCart) {
    cached = cart.lines.length ? cart : EMPTY_GUEST_CART;
    try {
      if (cached.lines.length) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cached));
      else window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Storage unavailable: the cart lasts for this tab.
    }
    listeners.forEach((listener) => listener());
  },

  clear() {
    guestCartStore.set(EMPTY_GUEST_CART);
  },

  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY && event.key !== null) return;
      cached = undefined;
      listener();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  },
};

/** The server cart doesn't know the vendor's storefront slug, so it's remembered here. */
const VENDOR_KEY = "asoose.cartVendor";

export const cartVendorMemory = {
  get(): VendorRef | null {
    try {
      const raw = window.localStorage.getItem(VENDOR_KEY);
      return raw ? (JSON.parse(raw) as VendorRef) : null;
    } catch {
      return null;
    }
  },
  set(vendor: VendorRef | null) {
    try {
      if (vendor) window.localStorage.setItem(VENDOR_KEY, JSON.stringify(vendor));
      else window.localStorage.removeItem(VENDOR_KEY);
    } catch {
      // Ignore: only used for the "back to store" link.
    }
  },
};
