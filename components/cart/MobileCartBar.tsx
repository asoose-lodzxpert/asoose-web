"use client";

import { usePathname } from "next/navigation";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart/cart-provider";
import { formatNaira } from "@/lib/format";
import { routes } from "@/lib/site";

/** Sticky "View cart" bar on phones, so the cart is one tap away while browsing. */
export function MobileCartBar() {
  const cart = useCart();
  const pathname = usePathname();

  // Detail pages and the delivery, ride and stay flows pin their own action bar in the same spot.
  const hidden =
    cart.itemCount === 0 ||
    cart.drawerOpen ||
    [routes.checkout, "/dish", "/product", routes.send, "/delivery", "/track", routes.ride, "/stay/checkout", "/stay/booking"].some((path) =>
      pathname.startsWith(path),
    );
  if (hidden) return null;

  return (
    <div className="animate-in fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:hidden">
      <button
        type="button"
        onClick={() => cart.setDrawerOpen(true)}
        className="flex w-full items-center gap-3 rounded-2xl bg-brand-500 px-4 py-3.5 text-white shadow-xl shadow-brand-900/25 active:scale-[0.99]"
      >
        <span className="relative">
          <ShoppingBag className="size-5" aria-hidden />
          <span className="absolute -right-2 -top-2 grid min-w-4 place-items-center rounded-full bg-white px-1 text-[10px] font-bold text-brand-600">
            {cart.itemCount}
          </span>
        </span>
        <span className="flex-1 text-left font-semibold">View cart</span>
        <span className="font-bold tabular-nums">{formatNaira(cart.subtotal)}</span>
      </button>
    </div>
  );
}
