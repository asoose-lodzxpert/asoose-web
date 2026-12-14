"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { canGoBackInApp } from "@/lib/navigation-history";
import { cn } from "@/lib/utils";

type BackButtonProps = {
  /** Where to go when there is no earlier page on this site, e.g. the visitor opened a shared link. */
  fallbackHref: string;
  /** Visible text for the `link` variant; the accessible name for `overlay`. */
  label?: string;
  /** `link`: text above a page heading. `overlay`: round button floating on an image or banner. */
  variant?: "link" | "overlay";
  className?: string;
};

/** Returns to the previous page, or to `fallbackHref` when the visitor arrived from outside the site. */
export function BackButton({ fallbackHref, label = "Back", variant = "link", className }: BackButtonProps) {
  const router = useRouter();

  function goBack() {
    if (canGoBackInApp()) router.back();
    else router.push(fallbackHref);
  }

  if (variant === "overlay") {
    return (
      <button
        type="button"
        onClick={goBack}
        aria-label={label}
        className={cn(
          "grid size-10 place-items-center rounded-full bg-white/90 text-ink shadow-md ring-1 ring-black/5 backdrop-blur hover:bg-white",
          className,
        )}
      >
        <ArrowLeft className="size-[18px]" aria-hidden />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={goBack}
      className={cn("inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-ink", className)}
    >
      <ArrowLeft className="size-4" aria-hidden /> {label}
    </button>
  );
}
