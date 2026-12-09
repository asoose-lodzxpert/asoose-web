"use client";

import { ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";

/** Asked when an item comes from a different vendor than the cart's current one. */
export function ReplaceCartDialog({
  conflict,
  onChoose,
}: {
  conflict: { current: string; next: string } | null;
  onChoose: (replace: boolean) => void;
}) {
  return (
    <Dialog open={conflict !== null} onClose={() => onChoose(false)} labelledBy="replace-cart-title">
      {conflict && (
        <div className="p-6 text-center sm:p-8">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-accent-50 text-accent-600">
            <ShoppingBag className="size-7" />
          </span>
          <h2 id="replace-cart-title" className="mt-5 text-xl font-bold">
            Start a new cart?
          </h2>
          <p className="mt-2 text-slate-600">
            Your cart has items from <span className="font-semibold text-ink">{conflict.current}</span>.
            You can only order from one place at a time. Clear it and add from{" "}
            <span className="font-semibold text-ink">{conflict.next}</span> instead?
          </p>
          <div className="mt-7 grid gap-2 sm:grid-cols-2">
            <Button variant="secondary" onClick={() => onChoose(false)}>
              Keep current cart
            </Button>
            <Button onClick={() => onChoose(true)} autoFocus>
              Start new cart
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
