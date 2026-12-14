"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef } from "react";
import { CarTaxiFront, Hotel, Store, Truck, type LucideIcon } from "lucide-react";
import { links, routes } from "@/lib/site";

type Service = { href: string; icon: LucideIcon; label: string; subtitle: string; background: string };

// Same cards, colours and wording as the app's home screen (_ExploreServicesCarousel).
const SERVICES: Service[] = [
  { href: links.vendors(), icon: Store, label: "Order", subtitle: "Food, drugs & groceries", background: "#FCE4EC" },
  { href: routes.ride, icon: CarTaxiFront, label: "Ride", subtitle: "Get there fast", background: "#FFF3E0" },
  { href: routes.send, icon: Truck, label: "Delivery", subtitle: "Deliver anything", background: "#E3F2FD" },
  { href: routes.stays, icon: Hotel, label: "Accommodation", subtitle: "Book a place to stay", background: "#E8F5E9" },
];

/** The set is repeated so the strip can loop: once it has moved a whole set along, it jumps back unseen. */
const LOOPS = 3;
const INTERVAL_MS = 3000;
const GLIDE_MS = 800;
const RESUME_MS = 4000;
/** From this width all four cards fit in one row, so the strip stands still. */
const STATIC_QUERY = "(min-width: 768px)";

/**
 * A strip of service cards that slides along by itself on phones, like the app. Touching or hovering
 * pauses it. On wider screens the four cards simply sit in a row.
 */
export function ExploreServices() {
  const stripRef = useRef<HTMLUListElement>(null);
  const tickRef = useRef<number | undefined>(undefined);
  const resumeRef = useRef<number | undefined>(undefined);
  const hoveringRef = useRef(false);

  const advance = useCallback(() => {
    const strip = stripRef.current;
    if (!strip || hoveringRef.current || document.hidden || window.matchMedia(STATIC_QUERY).matches) return;
    const items = strip.children;
    if (items.length < 2) return;
    const step = (items[1] as HTMLElement).offsetLeft - (items[0] as HTMLElement).offsetLeft;
    const oneSet = step * SERVICES.length;
    strip.scrollBy({ left: step, behavior: "smooth" });
    window.setTimeout(() => {
      if (strip.scrollLeft >= oneSet) strip.scrollLeft -= oneSet;
    }, GLIDE_MS);
  }, []);

  const start = useCallback(() => {
    window.clearInterval(tickRef.current);
    tickRef.current = window.setInterval(advance, INTERVAL_MS);
  }, [advance]);

  const pause = useCallback(() => {
    window.clearInterval(tickRef.current);
    window.clearTimeout(resumeRef.current);
    resumeRef.current = window.setTimeout(start, RESUME_MS);
  }, [start]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    start();
    return () => {
      window.clearInterval(tickRef.current);
      window.clearTimeout(resumeRef.current);
    };
  }, [start]);

  return (
    <section className="mt-8" aria-labelledby="explore-services">
      <h2 id="explore-services" className="text-xl font-bold tracking-tight text-ink">
        Explore services
      </h2>
      <ul
        ref={stripRef}
        onPointerDown={pause}
        onTouchStart={pause}
        onWheel={pause}
        onFocus={pause}
        onMouseEnter={() => (hoveringRef.current = true)}
        onMouseLeave={() => (hoveringRef.current = false)}
        className="no-scrollbar -mx-4 mt-3.5 flex gap-2.5 overflow-x-auto px-4 py-2 sm:mx-0 sm:px-0 md:grid md:grid-cols-4 md:gap-4 md:overflow-visible"
      >
        {Array.from({ length: LOOPS }, (_, loop) =>
          SERVICES.map(({ href, icon: Icon, label, subtitle, background }) => (
            <li key={`${loop}-${label}`} className={loop > 0 ? "shrink-0 md:hidden" : "shrink-0"} aria-hidden={loop > 0 || undefined}>
              <Link
                href={href}
                tabIndex={loop > 0 ? -1 : undefined}
                style={{ backgroundColor: background }}
                className="flex size-36 flex-col items-center justify-center rounded-2xl px-2 text-center shadow-[0_4px_12px_rgba(13,27,42,0.04)] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 sm:size-40 md:h-40 md:w-full"
              >
                <Icon className="size-9 text-brand-500 sm:size-10" strokeWidth={1.75} aria-hidden />
                <span className="mt-2.5 text-sm font-bold text-ink">{label}</span>
                <span className="mt-0.5 w-full truncate text-[11px] text-slate-500">{subtitle}</span>
              </Link>
            </li>
          )),
        )}
      </ul>
    </section>
  );
}
