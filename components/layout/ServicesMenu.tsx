"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { BedDouble, Car, ChevronDown, LayoutGrid, Package } from "lucide-react";
import { routes } from "@/lib/site";
import { cn } from "@/lib/utils";

export const SERVICES = [
  { href: routes.ride, icon: Car, title: "Book a ride", text: "Get a car to anywhere in town." },
  { href: routes.send, icon: Package, title: "Send a package", text: "A rider picks it up and drops it off." },
  { href: routes.stays, icon: BedDouble, title: "Book a stay", text: "Hotels and apartments near you." },
] as const;

/** Header menu for the services beyond shopping: rides, packages and stays. */
export function ServicesMenu() {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label="Services"
        className="inline-flex h-10 items-center gap-1.5 rounded-full px-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 lg:px-3"
      >
        <LayoutGrid className="size-5" aria-hidden />
        <span className="hidden lg:inline">Services</span>
        <ChevronDown className={cn("hidden size-4 transition-transform lg:block", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div
          id={menuId}
          className="animate-in absolute right-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl bg-white p-2 shadow-xl shadow-ink/10 ring-1 ring-slate-200"
        >
          <ul>
            {SERVICES.map(({ href, icon: Icon, title, text }) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={() => setOpen(false)}
                  className="flex items-start gap-3 rounded-xl p-3 hover:bg-slate-50"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-ink">{title}</span>
                    <span className="block text-xs text-slate-500">{text}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
