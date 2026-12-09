"use client";

import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { links } from "@/lib/site";
import { cn } from "@/lib/utils";

/** Search dishes and products; submits to the search page. */
export function SearchBox({
  defaultValue = "",
  size = "md",
  className,
  autoFocus,
}: {
  defaultValue?: string;
  size?: "md" | "lg";
  className?: string;
  autoFocus?: boolean;
}) {
  const router = useRouter();

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        const q = String(new FormData(event.currentTarget).get("q") ?? "").trim();
        if (q) router.push(links.search(q));
      }}
      className={cn("relative", className)}
    >
      <Search
        className={cn(
          "pointer-events-none absolute top-1/2 -translate-y-1/2 text-slate-400",
          size === "lg" ? "left-4 size-5" : "left-3.5 size-4",
        )}
        aria-hidden
      />
      <input
        // Remount when the query changes so the field reflects the current search.
        key={defaultValue}
        name="q"
        type="search"
        defaultValue={defaultValue}
        autoFocus={autoFocus}
        enterKeyHint="search"
        placeholder="Search dishes, groceries, drinks…"
        aria-label="Search dishes and products"
        className={cn(
          "w-full rounded-full bg-slate-100 text-ink placeholder:text-slate-500 transition-colors",
          "focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-500/15 focus:ring-offset-0",
          "border border-transparent focus:border-brand-400",
          size === "lg" ? "h-14 pl-12 pr-5 text-base shadow-sm" : "h-10 pl-10 pr-4 text-sm",
        )}
      />
    </form>
  );
}
