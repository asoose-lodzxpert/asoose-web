"use client";

import { Loader2, Plus } from "lucide-react";
import { useCart, type CartItemInput } from "@/lib/cart/cart-provider";
import { QuantityStepper } from "./QuantityStepper";

/**
 * One-tap add on cards: a "+" button that turns into a stepper once the item
 * is in the cart, so quantity can be changed without leaving the page.
 */
export function QuickAdd({ item, disabled = false }: { item: CartItemInput; disabled?: boolean }) {
  const cart = useCart();
  const line = cart.lineFor(item.type, item.id);
  const adding = cart.isAdding(item.type, item.id);

  if (line) {
    return (
      <QuantityStepper
        size="sm"
        tone="brand"
        value={line.quantity}
        itemName={item.name}
        onChange={(quantity) => cart.setQuantity(line, quantity)}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => void cart.add(item)}
      disabled={disabled || adding}
      aria-label={`Add ${item.name} to cart`}
      className="grid size-9 place-items-center rounded-full bg-white text-brand-600 shadow-lg shadow-ink/15 ring-1 ring-slate-200 transition-all hover:scale-105 hover:bg-brand-500 hover:text-white active:scale-95 disabled:pointer-events-none disabled:opacity-50"
    >
      {adding ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-5" strokeWidth={2.5} />}
    </button>
  );
}
