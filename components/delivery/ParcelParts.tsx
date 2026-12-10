"use client";

import { useState } from "react";
import { Check, CircleDot, Link2, MapPin, Phone, Share2, Star } from "lucide-react";
import type { ParcelAddress, ParcelRider, ParcelStatus } from "@/lib/api/parcels";
import { links } from "@/lib/site";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { PARCEL_STEPS, parcelStatusLabel, parcelStatusTone } from "./parcel-status";

/** Pieces shared by the signed-in delivery page and the public tracking page. */

export function ParcelStatusBadge({ status, className }: { status: ParcelStatus; className?: string }) {
  return (
    <span
      className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold", parcelStatusTone(status), className)}
    >
      {parcelStatusLabel(status)}
    </span>
  );
}

export function ParcelTimeline({ current, scheduledAt }: { current: number; scheduledAt?: string | null }) {
  return (
    <ol className="rounded-3xl bg-white p-6 ring-1 ring-slate-200/80" aria-label="Delivery progress">
      {PARCEL_STEPS.map((item, index) => {
        const done = index < current;
        const active = index === current;
        const label = index === 0 && scheduledAt ? "Scheduled" : item.label;
        return (
          <li key={item.key} className="relative flex gap-4 pb-6 last:pb-0">
            {index < PARCEL_STEPS.length - 1 && (
              <span
                aria-hidden
                className={cn(
                  "absolute left-[11px] top-7 h-[calc(100%-1.5rem)] w-0.5",
                  done ? "bg-brand-500" : "bg-slate-200",
                )}
              />
            )}
            <span
              className={cn(
                "relative grid size-6 shrink-0 place-items-center rounded-full",
                done && "bg-brand-500 text-white",
                active && "bg-brand-500 ring-4 ring-brand-100",
                !done && !active && "bg-slate-200",
              )}
            >
              {done && <Check className="size-3.5" aria-hidden />}
              {active && <span className="size-2 animate-pulse rounded-full bg-white" />}
            </span>
            <span
              className={cn("text-sm", active ? "font-semibold text-ink" : done ? "text-slate-700" : "text-slate-400")}
              aria-current={active ? "step" : undefined}
            >
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export const addressLine = (address: ParcelAddress | null) =>
  address ? address.address || [address.street, address.city].filter(Boolean).join(", ") : "—";

export function ParcelRoute({
  pickup,
  dropoff,
  pickupNote,
  dropoffNote,
}: {
  pickup: ParcelAddress | null;
  dropoff: ParcelAddress | null;
  pickupNote?: string;
  dropoffNote?: string;
}) {
  return (
    <ol className="space-y-4">
      <RouteStop icon={<CircleDot className="size-4" aria-hidden />} label="Pickup" address={addressLine(pickup)} note={pickupNote} />
      <RouteStop icon={<MapPin className="size-4" aria-hidden />} label="Drop-off" address={addressLine(dropoff)} note={dropoffNote} />
    </ol>
  );
}

function RouteStop({ icon, label, address, note }: { icon: React.ReactNode; label: string; address: string; note?: string }) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600">{icon}</span>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</p>
        <p className="mt-0.5 text-sm font-medium text-ink">{address}</p>
        {note && <p className="text-sm text-slate-500">{note}</p>}
      </div>
    </li>
  );
}

export function RiderCard({
  rider,
  showPhone,
  title = "Your rider",
}: {
  rider: ParcelRider;
  showPhone: boolean;
  title?: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-3xl bg-white p-5 ring-1 ring-slate-200/80">
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-500 text-lg font-bold text-white">
        {rider.name.charAt(0).toUpperCase() || "R"}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</p>
        <p className="truncate font-semibold text-ink">{rider.name}</p>
        <p className="flex items-center gap-1.5 text-sm text-slate-500">
          {rider.vehicleType && <span>{rider.vehicleType.charAt(0) + rider.vehicleType.slice(1).toLowerCase()}</span>}
          {typeof rider.rating === "number" && rider.rating > 0 && (
            <span className="inline-flex items-center gap-0.5">
              · <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden /> {rider.rating.toFixed(1)}
            </span>
          )}
        </p>
      </div>
      {showPhone && rider.phone && (
        <a
          href={`tel:${rider.phone}`}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-white hover:bg-black"
        >
          <Phone className="size-4" aria-hidden />
          Call
        </a>
      )}
    </div>
  );
}

/** Shares the public tracking page, or copies its link where sharing isn't supported. */
export function ShareTrackingButton({ trackingId, className }: { trackingId: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = `${window.location.origin}${links.track(trackingId)}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Track your Asoose delivery", url });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copy the tracking link", url);
    }
  }

  return (
    <Button variant="secondary" onClick={() => void share()} className={className}>
      {copied ? <Link2 className="size-4 text-emerald-600" aria-hidden /> : <Share2 className="size-4" aria-hidden />}
      {copied ? "Link copied" : "Share tracking link"}
    </Button>
  );
}
