"use client";

import { Minus, Plus } from "lucide-react";
import { toYmd } from "@/lib/format";
import { cn } from "@/lib/utils";
import { nightsBetween, thisWeekend, todayYmd, tonight } from "./stay-utils";

/** Check-in/out inputs with the app's "Tonight" and "This weekend" shortcuts, plus guests. */
export function StayDates({
  checkIn,
  checkOut,
  guests,
  onChange,
  maxGuests = 20,
  compact = false,
}: {
  checkIn: string;
  checkOut: string;
  guests: number;
  onChange: (next: { checkIn: string; checkOut: string; guests: number }) => void;
  maxGuests?: number;
  compact?: boolean;
}) {
  const nights = checkIn && checkOut ? nightsBetween(checkIn, checkOut) : 0;
  const set = (patch: Partial<{ checkIn: string; checkOut: string; guests: number }>) =>
    onChange({ checkIn, checkOut, guests, ...patch });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {[
          { label: "Tonight", dates: tonight() },
          { label: "This weekend", dates: thisWeekend() },
        ].map(({ label, dates }) => {
          const active = dates.checkIn === checkIn && dates.checkOut === checkOut;
          return (
            <button
              key={label}
              type="button"
              onClick={() => set(dates)}
              aria-pressed={active}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 transition-colors",
                active ? "bg-ink text-white ring-ink" : "bg-white text-slate-700 ring-slate-200 hover:bg-slate-50",
              )}
            >
              {label}
            </button>
          );
        })}
      </div>
      <div className={cn("grid grid-cols-2 gap-3", !compact && "sm:grid-cols-[1fr_1fr_auto]")}>
        <DateField
          label="Check-in"
          value={checkIn}
          min={todayYmd()}
          onChange={(value) => {
            // Keep at least one night.
            const out = checkOut && value && checkOut > value ? checkOut : value ? toYmd(new Date(Date.parse(value) + 86_400_000)) : "";
            set({ checkIn: value, checkOut: out });
          }}
        />
        <DateField
          label="Check-out"
          value={checkOut}
          min={checkIn ? toYmd(new Date(Date.parse(checkIn) + 86_400_000)) : todayYmd()}
          onChange={(value) => set({ checkOut: value })}
        />
        <div className={cn("col-span-2", !compact && "sm:col-span-1")}>
          <span className="block text-sm font-medium text-slate-700">Guests</span>
          <div className="mt-1.5 flex h-11 items-center justify-between gap-1 rounded-xl border border-slate-200 bg-white px-1.5">
            <button
              type="button"
              onClick={() => set({ guests: Math.max(1, guests - 1) })}
              disabled={guests <= 1}
              aria-label="Fewer guests"
              className="grid size-8 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-40"
            >
              <Minus className="size-4" />
            </button>
            <span className="min-w-[4.5rem] text-center text-sm font-semibold text-ink" aria-live="polite">
              {guests} {guests === 1 ? "guest" : "guests"}
            </span>
            <button
              type="button"
              onClick={() => set({ guests: Math.min(maxGuests, guests + 1) })}
              disabled={guests >= maxGuests}
              aria-label="More guests"
              className="grid size-8 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-40"
            >
              <Plus className="size-4" />
            </button>
          </div>
        </div>
      </div>
      {nights > 0 && (
        <p className="text-sm text-slate-500">
          {nights} {nights === 1 ? "night" : "nights"}
        </p>
      )}
    </div>
  );
}

function DateField({ label, value, min, onChange }: { label: string; value: string; min: string; onChange: (value: string) => void }) {
  return (
    <label className="block min-w-0">
      <span className="block text-sm font-medium text-slate-700">{label}</span>
      <input
        type="date"
        value={value}
        min={min}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 block h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 text-[15px] text-ink focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
      />
    </label>
  );
}
