"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, LocateFixed, MapPin } from "lucide-react";
import { useLocation } from "@/lib/location/location-provider";
import { cn } from "@/lib/utils";

/** Header dropdown: shop near your current location, or pick a city. */
export function CityPicker({ className }: { className?: string }) {
  const location = useLocation();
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

  const usingGps = !location.selectedCity;
  const gpsUnavailable = location.geoStatus === "denied" || location.geoStatus === "unsupported";

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-haspopup="true"
        className="flex max-w-[11rem] items-center gap-1.5 rounded-full px-2.5 py-1.5 text-sm font-semibold text-ink transition-colors hover:bg-slate-100 sm:max-w-[14rem]"
      >
        <MapPin className="size-4 shrink-0 text-brand-500" aria-hidden />
        <span className="truncate">{location.label}</span>
        <ChevronDown
          className={cn("size-4 shrink-0 text-slate-400 transition-transform", open && "rotate-180")}
          aria-hidden
        />
      </button>

      {open && (
        <div
          id={menuId}
          className="animate-in absolute left-0 top-full z-50 mt-2 w-72 overflow-hidden rounded-2xl bg-white p-1.5 shadow-2xl shadow-ink/15 ring-1 ring-slate-200"
        >
          <button
            type="button"
            onClick={() => {
              location.detectLocation();
              setOpen(false);
            }}
            className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-slate-50"
          >
            <LocateFixed className="mt-0.5 size-5 shrink-0 text-brand-500" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-ink">Use my current location</span>
              <span className="block text-xs text-slate-500">
                {gpsUnavailable
                  ? "Allow location access in your browser"
                  : location.detectedCity
                    ? `Near ${location.detectedCity.name}`
                    : "Show what's available near you"}
              </span>
            </span>
            {usingGps && !gpsUnavailable && <Check className="mt-0.5 size-4 text-brand-500" aria-hidden />}
          </button>

          <p className="px-3 pb-1 pt-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Cities
          </p>
          <ul className="max-h-72 overflow-y-auto">
            {location.cities.map((city) => {
              const selected = location.selectedCity?.id === city.id;
              return (
                <li key={city.id}>
                  <button
                    type="button"
                    onClick={() => {
                      location.selectCity(city);
                      setOpen(false);
                    }}
                    aria-pressed={selected}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm hover:bg-slate-50"
                  >
                    <span>
                      <span className="font-medium text-ink">{city.name}</span>
                      <span className="text-slate-400"> · {city.state}</span>
                    </span>
                    {selected && <Check className="size-4 text-brand-500" aria-hidden />}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
