"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import { MAX_ITEM_QUANTITY } from "@/lib/cart/cart-provider";
import { cn } from "@/lib/utils";

interface QuantityStepperProps {
  value: number;
  onChange: (value: number) => void;
  /** Used in button labels, e.g. "Remove one Jollof Rice". */
  itemName: string;
  size?: "sm" | "md";
  /** Dark pill over images, light pill in lists. */
  tone?: "brand" | "light";
  disabled?: boolean;
}

export function QuantityStepper({
  value,
  onChange,
  itemName,
  size = "md",
  tone = "light",
  disabled = false,
}: QuantityStepperProps) {
  const button = cn(
    "grid place-items-center rounded-full transition-colors disabled:opacity-40",
    size === "sm" ? "size-8" : "size-10",
    tone === "brand" ? "hover:bg-white/15" : "hover:bg-slate-200/70",
  );
  const DecreaseIcon = value === 1 ? Trash2 : Minus;

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full",
        tone === "brand" ? "bg-brand-500 text-white shadow-lg shadow-brand-900/20" : "bg-slate-100 text-ink",
      )}
    >
      <button
        type="button"
        className={button}
        onClick={() => onChange(value - 1)}
        disabled={disabled}
        aria-label={value === 1 ? `Remove ${itemName}` : `Remove one ${itemName}`}
      >
        <DecreaseIcon className={size === "sm" ? "size-3.5" : "size-4"} />
      </button>
      <span
        className={cn("min-w-6 text-center font-semibold tabular-nums", size === "sm" ? "text-sm" : "text-base")}
        aria-live="polite"
        aria-label={`${value} in cart`}
      >
        {value}
      </span>
      <button
        type="button"
        className={button}
        onClick={() => onChange(value + 1)}
        disabled={disabled || value >= MAX_ITEM_QUANTITY}
        aria-label={`Add one more ${itemName}`}
      >
        <Plus className={size === "sm" ? "size-3.5" : "size-4"} />
      </button>
    </div>
  );
}
