"use client";

import { useTransition } from "react";
import { useCooldown } from "@/lib/use-cooldown";

const COOLDOWN_SECONDS = 60;

/**
 * "Didn't get it? Resend code" with a cooldown. `onResend` reports its own
 * errors and resolves to true when a code was sent, which starts the cooldown.
 */
export function ResendCode({ onResend }: { onResend: () => Promise<boolean> }) {
  const [pending, startTransition] = useTransition();
  const cooldown = useCooldown();

  function handleClick() {
    startTransition(async () => {
      if (await onResend()) cooldown.start(COOLDOWN_SECONDS);
    });
  }

  return (
    <p className="text-sm text-slate-600">
      Didn&apos;t get it?{" "}
      <button
        type="button"
        onClick={handleClick}
        disabled={pending || cooldown.active}
        className="font-semibold text-brand-600 hover:text-brand-700 disabled:cursor-not-allowed disabled:text-slate-400"
      >
        {cooldown.active
          ? `Resend in ${cooldown.remaining}s`
          : pending
            ? "Sending…"
            : "Resend code"}
      </button>
    </p>
  );
}
