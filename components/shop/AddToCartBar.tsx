"use client";

import { useState } from "react";
import { ShoppingBag } from "lucide-react";
import { useCart, type CartItemInput } from "@/lib/cart/cart-provider";
import { formatNaira } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { QuantityStepper } from "./QuantityStepper";

/**
 * Quantity + "Add to cart" for detail pages. Inline on desktop; pinned to the
 * bottom of the screen on phones so it's always within thumb reach.
 */
export function AddToCartBar({
  item,
  disabledReason,
}: {
  item: CartItemInput;
  /** When set, adding is disabled and this explains why. */
  disabledReason?: string | null;
}) {
  const cart = useCart();
  const [quantity, setQuantity] = useState(1);
  const inCart = cart.quantityOf(item.type, item.id);
  const adding = cart.isAdding(item.type, item.id);

  async function handleAdd() {
    await cart.add(item, quantity);
    setQuantity(1);
  }

  const controls = (
    <div className="flex items-center gap-3">
      <QuantityStepper
        value={quantity}
        onChange={(value) => setQuantity(Math.max(1, value))}
        itemName={item.name}
        disabled={Boolean(disabledReason)}
      />
      <Button
        size="lg"
        className="flex-1"
        onClick={() => void handleAdd()}
        loading={adding}
        disabled={Boolean(disabledReason)}
      >
        {!adding && <ShoppingBag className="size-5" aria-hidden />}
        {disabledReason ?? `Add · ${formatNaira(item.price * quantity)}`}
      </Button>
    </div>
  );

  return (
    <>
      <div className="hidden md:block">
        {controls}
        {inCart > 0 && (
          <p className="mt-3 text-sm text-slate-500">
            {inCart} already in your cart ·{" "}
            <button
              type="button"
              onClick={() => cart.setDrawerOpen(true)}
              className="font-semibold text-brand-600 hover:text-brand-700"
            >
              View cart
            </button>
          </p>
        )}
      </div>

      {/* Phones: pinned above the safe area; the page reserves space for it. */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur md:hidden">
        {inCart > 0 && (
          <button
            type="button"
            onClick={() => cart.setDrawerOpen(true)}
            className="mb-2 w-full text-center text-sm text-slate-500"
          >
            {inCart} in your cart · <span className="font-semibold text-brand-600">View cart</span>
          </button>
        )}
        {controls}
      </div>
    </>
  );
}
