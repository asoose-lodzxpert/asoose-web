"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShoppingBag, X } from "lucide-react";
import { useAuth } from "@/lib/auth/auth-provider";
import { useCart } from "@/lib/cart/cart-provider";
import { formatNaira } from "@/lib/format";
import { links, routes } from "@/lib/site";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { QuantityStepper } from "@/components/shop/QuantityStepper";

export function CartDrawer() {
  const cart = useCart();
  const { status } = useAuth();
  const router = useRouter();
  const close = () => cart.setDrawerOpen(false);

  function goToCheckout() {
    close();
    // Guests sign in first; their cart moves to the account automatically.
    router.push(
      status === "authenticated"
        ? routes.checkout
        : `${routes.login}?next=${encodeURIComponent(routes.checkout)}`,
    );
  }

  return (
    <Dialog open={cart.drawerOpen} onClose={close} variant="sheet" labelledBy="cart-title">
      <div className="flex h-full flex-col">
        <header className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="min-w-0">
            <h2 id="cart-title" className="text-lg font-bold">
              Your cart
            </h2>
            {cart.vendor && (
              <p className="truncate text-sm text-slate-500">
                From{" "}
                {cart.vendor.slug ? (
                  <Link
                    href={links.vendor(cart.vendor.slug)}
                    onClick={close}
                    className="font-medium text-brand-600 hover:text-brand-700"
                  >
                    {cart.vendor.name}
                  </Link>
                ) : (
                  <span className="font-medium text-ink">{cart.vendor.name}</span>
                )}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={close}
            className="-mr-2 rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-ink"
            aria-label="Close cart"
          >
            <X className="size-5" />
          </button>
        </header>

        {cart.lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <span className="grid size-16 place-items-center rounded-2xl bg-slate-100 text-slate-400">
              <ShoppingBag className="size-8" />
            </span>
            <p className="mt-5 text-lg font-semibold">Your cart is empty</p>
            <p className="mt-1 text-slate-500">Add dishes or products and they&apos;ll show up here.</p>
            <Button variant="secondary" className="mt-6" onClick={close}>
              Keep browsing
            </Button>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-slate-100 overflow-y-auto px-5">
              {cart.lines.map((line) => (
                <li key={line.lineId} className="flex gap-3 py-4">
                  <RemoteImage src={line.image} alt="" className="size-16 shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 font-medium text-ink">{line.name}</p>
                    {!line.available && (
                      <p className="text-xs font-medium text-red-600">No longer available</p>
                    )}
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <QuantityStepper
                        size="sm"
                        value={line.quantity}
                        itemName={line.name}
                        onChange={(quantity) => cart.setQuantity(line, quantity)}
                      />
                      <span className="font-semibold tabular-nums">{formatNaira(line.lineTotal)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <footer className="space-y-3 border-t border-slate-100 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
              {cart.amountToMinimum > 0 && (
                <p className="rounded-xl bg-accent-50 px-3 py-2 text-sm text-accent-600">
                  Add {formatNaira(cart.amountToMinimum)} more to reach this vendor&apos;s minimum order.
                </p>
              )}
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Subtotal</span>
                <span className="text-lg font-bold tabular-nums">{formatNaira(cart.subtotal)}</span>
              </div>
              <p className="text-xs text-slate-500">Delivery and service fees are calculated at checkout.</p>
              <Button
                size="lg"
                fullWidth
                onClick={goToCheckout}
                disabled={!cart.ready || cart.amountToMinimum > 0}
              >
                {status === "authenticated" ? "Go to checkout" : "Log in to check out"}
              </Button>
              <button
                type="button"
                onClick={() => void cart.clear()}
                className="w-full text-center text-sm font-medium text-slate-500 hover:text-red-600"
              >
                Clear cart
              </button>
            </footer>
          </>
        )}
      </div>
    </Dialog>
  );
}
