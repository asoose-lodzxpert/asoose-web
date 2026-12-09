import { ApiError, apiRequest } from "./client";

export interface ServerCartItem {
  id: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  menuItemId: string | null;
  productId: string | null;
  menuItem: { id: string; name: string; image: string | null; isAvailable: boolean } | null;
  product: { id: string; name: string; image: string | null; isAvailable: boolean } | null;
}

export interface ServerCart {
  id: string;
  items: ServerCartItem[];
  summary: {
    cartKind: "EMPTY" | "RESTAURANT" | "STORE";
    itemCount: number;
    subtotal: number;
    minimumOrder: number;
    meetsMinimumOrder: boolean;
    amountToMinimum: number;
    restaurantName: string | null;
    storeName: string | null;
  };
}

export type CartItemRef = { menuItemId: string } | { productId: string };

export const cartApi = {
  get: (signal?: AbortSignal) => apiRequest<ServerCart>("/cart", { auth: true, signal }),

  /** Adds to the line's existing quantity if the item is already in the cart. */
  add: (item: CartItemRef, quantity: number) =>
    apiRequest<ServerCart>("/cart/items", {
      method: "POST",
      auth: true,
      body: { ...item, quantity },
    }),

  setQuantity: (lineId: string, quantity: number) =>
    apiRequest<ServerCart>(`/cart/items/${lineId}`, {
      method: "PATCH",
      auth: true,
      body: { quantity },
    }),

  remove: (lineId: string) =>
    apiRequest<ServerCart>(`/cart/items/${lineId}`, { method: "DELETE", auth: true }),

  clear: () => apiRequest<unknown>("/cart", { method: "DELETE", auth: true }),
};

/**
 * The cart holds one vendor at a time; the backend rejects items from another
 * one ("…from another restaurant", "…another vendor type. Clear your cart first.").
 */
export function isVendorConflict(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.status === 400 &&
    /another (restaurant|store|vendor)|clear your cart/i.test(error.message)
  );
}
