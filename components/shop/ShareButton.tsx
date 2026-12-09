"use client";

import { Share2 } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/utils";

/** Native share sheet where available (phones), otherwise copy the link. */
export function ShareButton({ title, className }: { title: string; className?: string }) {
  const toast = useToast();

  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        // Dismissing the share sheet throws; nothing to do.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast({ message: "Link copied" });
    } catch {
      toast({ tone: "error", message: "Couldn't copy the link" });
    }
  }

  return (
    <button
      type="button"
      onClick={() => void share()}
      className={cn(
        "grid size-10 place-items-center rounded-full bg-white/90 text-ink shadow-md ring-1 ring-black/5 backdrop-blur hover:bg-white",
        className,
      )}
      aria-label="Share"
    >
      <Share2 className="size-[18px]" />
    </button>
  );
}
