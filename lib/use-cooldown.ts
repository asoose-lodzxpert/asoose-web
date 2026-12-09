"use client";

import { useEffect, useState } from "react";

/** Countdown in whole seconds, e.g. to throttle "Resend code" buttons. */
export function useCooldown() {
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (remaining <= 0) return;
    const timer = window.setTimeout(() => setRemaining((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [remaining]);

  return { remaining, active: remaining > 0, start: setRemaining };
}
