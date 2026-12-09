"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { cartApi, isVendorConflict, type CartItemRef, type ServerCart } from "@/lib/api/cart";
import { toErrorMessage } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/auth-provider";
import { useToast } from "@/components/ui/Toast";
import { ReplaceCartDialog } from "@/components/cart/ReplaceCartDialog";
import {
  EMPTY_GUEST_CART,
  cartVendorMemory,
  guestCartStore,
  type CartItemInput,
  type CartItemType,
  type GuestCart,
  type VendorRef,
} from "./guest-cart";

export type { CartItemInput, CartItemType } from "./guest-cart";

export const MAX_ITEM_QUANTITY = 99;

/** One cart row, the same shape whether it lives in the browser or on the server. */
export interface CartLine {
  /** Server cart-item id, or `type:itemId` for the guest cart. */
  lineId: string;
  type: CartItemType;
  itemId: string;
  name: string;
  image: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  available: boolean;
}

interface CartContextValue {
  /** "guest" carts live in the browser; "account" carts on the server. */
  mode: "guest" | "account";
  /** False while the server cart loads or a guest cart is being moved to the account. */
  ready: boolean;
  lines: CartLine[];
  itemCount: number;
  subtotal: number;
  vendor: { name: string; slug: string | null } | null;
  /** How much more is needed to reach the vendor's minimum order (account carts only). */
  amountToMinimum: number;
  add: (item: CartItemInput, quantity?: number) => Promise<void>;
  setQuantity: (line: CartLine, quantity: number) => void;
  clear: () => Promise<void>;
  quantityOf: (type: CartItemType, itemId: string) => number;
  lineFor: (type: CartItemType, itemId: string) => CartLine | undefined;
  isAdding: (type: CartItemType, itemId: string) => boolean;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

const getServerGuestCart = () => EMPTY_GUEST_CART;

const lineKey = (type: CartItemType, itemId: string) => `${type}:${itemId}`;
const itemRef = (type: CartItemType, itemId: string): CartItemRef =>
  type === "dish" ? { menuItemId: itemId } : { productId: itemId };

function fromServer(cart: ServerCart | undefined): CartLine[] {
  return (cart?.items ?? []).map((item) => {
    const source = item.menuItem ?? item.product;
    return {
      lineId: item.id,
      type: item.menuItemId ? "dish" : "product",
      itemId: (item.menuItemId ?? item.productId)!,
      name: source?.name ?? "Item",
      image: source?.image ?? null,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      lineTotal: item.lineTotal,
      available: source?.isAvailable ?? true,
    };
  });
}

function fromGuest(cart: GuestCart): CartLine[] {
  return cart.lines.map((line) => ({
    lineId: lineKey(line.type, line.itemId),
    type: line.type,
    itemId: line.itemId,
    name: line.name,
    image: line.image,
    unitPrice: line.unitPrice,
    quantity: line.quantity,
    lineTotal: line.unitPrice * line.quantity,
    available: true,
  }));
}

/** Recompute derived totals after an optimistic edit to the cached server cart. */
function withQuantity(cart: ServerCart, lineId: string, quantity: number): ServerCart {
  const items = cart.items
    .map((item) =>
      item.id === lineId ? { ...item, quantity, lineTotal: item.unitPrice * quantity } : item,
    )
    .filter((item) => item.quantity > 0);
  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  return {
    ...cart,
    items,
    summary: {
      ...cart.summary,
      itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
      subtotal,
      amountToMinimum: Math.max(0, cart.summary.minimumOrder - subtotal),
    },
  };
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { status, user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const guestCart = useSyncExternalStore(
    guestCartStore.subscribe,
    guestCartStore.get,
    getServerGuestCart,
  );

  const signedIn = status === "authenticated" && user !== null;
  const cartKey = useMemo(() => ["cart", user?.id] as const, [user?.id]);

  const { data: serverCart, isPending: serverPending } = useQuery({
    queryKey: cartKey,
    queryFn: ({ signal }) => cartApi.get(signal),
    enabled: signedIn,
  });

  const [syncing, setSyncing] = useState(false);
  const [adding, setAdding] = useState<Set<string>>(() => new Set());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [conflict, setConflict] = useState<{
    current: string;
    next: string;
    resolve: (replace: boolean) => void;
  } | null>(null);

  // Server writes run one at a time so rapid taps on a stepper apply in order.
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const enqueue = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const run = queue.current.then(task, task);
    queue.current = run.catch(() => undefined);
    return run;
  }, []);

  const setServerCart = useCallback(
    (cart: ServerCart) => queryClient.setQueryData(cartKey, cart),
    [queryClient, cartKey],
  );

  const confirmReplace = useCallback(
    (current: string, next: string) =>
      new Promise<boolean>((resolve) => setConflict({ current, next, resolve })),
    [],
  );

  // Move a guest cart into the account once the visitor signs in.
  const syncedFor = useRef<string | null>(null);
  useEffect(() => {
    if (status === "unauthenticated") syncedFor.current = null;
    if (!signedIn || !user || syncedFor.current === user.id) return;
    syncedFor.current = user.id;
    const pending = guestCartStore.get();
    if (!pending.lines.length) return;

    void (async () => {
      setSyncing(true);
      let failed = 0;
      try {
        await cartApi.clear();
        let latest: ServerCart | null = null;
        for (const line of pending.lines) {
          try {
            latest = await cartApi.add(itemRef(line.type, line.itemId), line.quantity);
          } catch {
            failed += 1;
          }
        }
        if (latest) setServerCart(latest);
        else await queryClient.invalidateQueries({ queryKey: cartKey });
        cartVendorMemory.set(pending.vendor);
        guestCartStore.clear();
        if (failed) {
          toast({
            tone: "error",
            message: `${failed} item${failed > 1 ? "s" : ""} in your cart ${failed > 1 ? "are" : "is"} no longer available.`,
          });
        }
      } catch (error) {
        toast({ tone: "error", message: toErrorMessage(error) });
      } finally {
        setSyncing(false);
      }
    })();
  }, [status, signedIn, user, cartKey, queryClient, setServerCart, toast]);

  const lines = useMemo(
    () => (signedIn ? fromServer(serverCart) : fromGuest(guestCart)),
    [signedIn, serverCart, guestCart],
  );

  const vendor = useMemo(() => {
    if (!lines.length) return null;
    if (!signedIn) return guestCart.vendor;
    const name = serverCart?.summary.restaurantName ?? serverCart?.summary.storeName ?? "";
    const remembered = cartVendorMemory.get();
    return { name, slug: remembered?.name === name ? remembered.slug : null };
  }, [lines.length, signedIn, guestCart.vendor, serverCart]);

  const markAdding = useCallback((key: string, on: boolean) => {
    setAdding((current) => {
      const next = new Set(current);
      if (on) next.add(key);
      else next.delete(key);
      return next;
    });
  }, []);

  const announceAdded = useCallback(
    (item: CartItemInput) =>
      toast({
        message: `${item.name} added to cart`,
        action: { label: "View cart", onClick: () => setDrawerOpen(true) },
      }),
    [toast],
  );

  const add = useCallback(
    async (item: CartItemInput, quantity = 1) => {
      const key = lineKey(item.type, item.id);

      if (!signedIn) {
        let cart = guestCartStore.get();
        const otherVendor =
          cart.lines.length > 0 && item.store && cart.vendor && cart.vendor.id !== item.store.id;
        if (otherVendor) {
          const replace = await confirmReplace(cart.vendor!.name, item.store!.name);
          if (!replace) return;
          cart = EMPTY_GUEST_CART;
        }
        const existing = cart.lines.find((l) => lineKey(l.type, l.itemId) === key);
        const nextLines = existing
          ? cart.lines.map((l) =>
              l === existing
                ? { ...l, quantity: Math.min(MAX_ITEM_QUANTITY, l.quantity + quantity) }
                : l,
            )
          : [
              ...cart.lines,
              {
                type: item.type,
                itemId: item.id,
                name: item.name,
                image: item.image,
                unitPrice: item.price,
                quantity,
              },
            ];
        guestCartStore.set({ vendor: item.store ?? cart.vendor, lines: nextLines });
        announceAdded(item);
        return;
      }

      markAdding(key, true);
      try {
        await enqueue(async () => {
          try {
            setServerCart(await cartApi.add(itemRef(item.type, item.id), quantity));
          } catch (error) {
            if (!isVendorConflict(error)) throw error;
            const current =
              serverCart?.summary.restaurantName ?? serverCart?.summary.storeName ?? "another vendor";
            const replace = await confirmReplace(current, item.store?.name ?? "this vendor");
            if (!replace) return;
            await cartApi.clear();
            setServerCart(await cartApi.add(itemRef(item.type, item.id), quantity));
          }
          cartVendorMemory.set(item.store);
          announceAdded(item);
        });
      } catch (error) {
        toast({ tone: "error", message: toErrorMessage(error) });
      } finally {
        markAdding(key, false);
      }
    },
    [signedIn, confirmReplace, announceAdded, markAdding, enqueue, setServerCart, serverCart, toast],
  );

  const setQuantity = useCallback(
    (line: CartLine, quantity: number) => {
      const next = Math.max(0, Math.min(MAX_ITEM_QUANTITY, quantity));

      if (!signedIn) {
        const cart = guestCartStore.get();
        guestCartStore.set({
          vendor: cart.vendor,
          lines: cart.lines
            .map((l) =>
              lineKey(l.type, l.itemId) === line.lineId ? { ...l, quantity: next } : l,
            )
            .filter((l) => l.quantity > 0),
        });
        return;
      }

      // Optimistic: update the cached cart now, reconcile with the server's answer.
      const cached = queryClient.getQueryData<ServerCart>(cartKey);
      if (cached) setServerCart(withQuantity(cached, line.lineId, next));

      void enqueue(async () => {
        try {
          setServerCart(
            next === 0
              ? await cartApi.remove(line.lineId)
              : await cartApi.setQuantity(line.lineId, next),
          );
        } catch (error) {
          toast({ tone: "error", message: toErrorMessage(error) });
          await queryClient.invalidateQueries({ queryKey: cartKey });
        }
      });
    },
    [signedIn, queryClient, cartKey, setServerCart, enqueue, toast],
  );

  const clear = useCallback(async () => {
    if (!signedIn) {
      guestCartStore.clear();
      return;
    }
    await enqueue(async () => {
      await cartApi.clear();
      await queryClient.invalidateQueries({ queryKey: cartKey });
    });
    cartVendorMemory.set(null);
  }, [signedIn, enqueue, queryClient, cartKey]);

  const value = useMemo<CartContextValue>(() => {
    const byKey = new Map(lines.map((l) => [lineKey(l.type, l.itemId), l]));
    return {
      mode: signedIn ? "account" : "guest",
      ready: !syncing && (!signedIn || !serverPending),
      lines,
      itemCount: lines.reduce((sum, l) => sum + l.quantity, 0),
      subtotal: lines.reduce((sum, l) => sum + l.lineTotal, 0),
      vendor,
      amountToMinimum: signedIn ? (serverCart?.summary.amountToMinimum ?? 0) : 0,
      add,
      setQuantity,
      clear,
      quantityOf: (type, itemId) => byKey.get(lineKey(type, itemId))?.quantity ?? 0,
      lineFor: (type, itemId) => byKey.get(lineKey(type, itemId)),
      isAdding: (type, itemId) => adding.has(lineKey(type, itemId)),
      drawerOpen,
      setDrawerOpen,
    };
  }, [
    signedIn,
    syncing,
    serverPending,
    lines,
    vendor,
    serverCart,
    add,
    setQuantity,
    clear,
    adding,
    drawerOpen,
  ]);

  return (
    <CartContext value={value}>
      {children}
      <ReplaceCartDialog
        conflict={conflict}
        onChoose={(replace) => {
          conflict?.resolve(replace);
          setConflict(null);
        }}
      />
    </CartContext>
  );
}

export function useCart(): CartContextValue {
  const context = use(CartContext);
  if (!context) throw new Error("useCart must be used within <CartProvider>");
  return context;
}

export type { VendorRef };
