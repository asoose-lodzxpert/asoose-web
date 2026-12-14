"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CircleX, PackageSearch } from "lucide-react";
import { ApiError, toErrorMessage } from "@/lib/api/client";
import { FINAL_PARCEL_STATUSES, parcelsApi } from "@/lib/api/parcels";
import { formatDateTime } from "@/lib/format";
import { links, routes } from "@/lib/site";
import { Alert } from "@/components/ui/Alert";
import { BackButton } from "@/components/ui/BackButton";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { PageSpinner } from "@/components/ui/Spinner";
import { ParcelRoute, ParcelStatusBadge, ParcelTimeline, RiderCard } from "./ParcelParts";
import { isCancelled, parcelStatusLabel, parcelStepIndex, sizeLabel } from "./parcel-status";

const POLL_MS = 15_000;

/** Public tracking for anyone with the link, e.g. the recipient. No sign-in. */
export function TrackView() {
  const trackingId = useSearchParams().get("id")?.trim();
  return (
    <Container className="max-w-2xl py-8 sm:py-12">
      <BackButton fallbackHref={routes.shop} className="mb-6" />
      {trackingId ? <Tracking key={trackingId} trackingId={trackingId} /> : <TrackForm />}
    </Container>
  );
}

function TrackForm({ initial = "", error }: { initial?: string; error?: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  return (
    <div className="text-center">
      <span className="mx-auto grid size-16 place-items-center rounded-full bg-brand-50 text-brand-600">
        <PackageSearch className="size-8" aria-hidden />
      </span>
      <h1 className="mt-4 text-2xl font-bold tracking-tight text-ink sm:text-3xl">Track a delivery</h1>
      <p className="mt-2 text-slate-500">Enter the tracking ID from the sender.</p>
      <form
        className="mx-auto mt-6 flex max-w-md flex-col gap-3 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault();
          if (value.trim()) router.push(links.track(value.trim()));
        }}
      >
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-label="Tracking ID"
          placeholder="e.g. TRK-M4X7K2-1A2B3C4D"
          className="h-12 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-4 font-mono text-sm uppercase placeholder:font-sans placeholder:normal-case placeholder:text-slate-400 focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
        />
        <Button type="submit" size="lg">
          Track
        </Button>
      </form>
      {error && (
        <Alert tone="error" className="mx-auto mt-4 max-w-md text-left">
          {error}
        </Alert>
      )}
    </div>
  );
}

function Tracking({ trackingId }: { trackingId: string }) {
  const { data: parcel, error, isPending } = useQuery({
    queryKey: ["track", trackingId],
    queryFn: ({ signal }) => parcelsApi.track(trackingId, signal),
    retry: (count, err) => !(err instanceof ApiError && err.status < 500) && count < 2,
    refetchInterval: (query) =>
      query.state.data && FINAL_PARCEL_STATUSES.has(query.state.data.status) ? false : POLL_MS,
  });

  if (error && !parcel) {
    const missing = error instanceof ApiError && error.status < 500;
    return (
      <TrackForm
        initial={trackingId}
        error={missing ? `We couldn't find a delivery with tracking ID ${trackingId}.` : toErrorMessage(error)}
      />
    );
  }
  if (isPending || !parcel) return <PageSpinner />;

  const cancelled = isCancelled(parcel.status);
  const final = FINAL_PARCEL_STATUSES.has(parcel.status);

  return (
    <>
      <title>{`Tracking ${parcel.trackingId} · Asoose`}</title>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">Asoose delivery</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {cancelled ? "Delivery cancelled" : parcelStatusLabel(parcel.status)}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Tracking ID <span className="font-mono font-medium text-ink">{parcel.trackingId}</span> ·{" "}
            {sizeLabel(parcel.size)}
          </p>
        </div>
        <ParcelStatusBadge status={parcel.status} className="mt-6" />
      </div>

      <div className="mt-6 space-y-6">
        {cancelled ? (
          <div className="flex items-center gap-3 rounded-3xl bg-red-50 p-5 ring-1 ring-red-200">
            <CircleX className="size-6 shrink-0 text-red-600" aria-hidden />
            <p className="font-semibold text-red-900">This delivery was cancelled.</p>
          </div>
        ) : (
          <ParcelTimeline current={parcelStepIndex(parcel.status)} scheduledAt={parcel.scheduledAt} />
        )}

        {parcel.rider && !final && <RiderCard rider={parcel.rider} showPhone={false} />}

        <section className="rounded-3xl bg-white p-6 ring-1 ring-slate-200/80">
          <h2 className="mb-4 font-bold text-ink">Route</h2>
          <ParcelRoute pickup={parcel.pickupAddress} dropoff={parcel.dropoffAddress} />
          <dl className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-600">
            {parcel.scheduledAt && <Row label="Pickup time" value={formatDateTime(parcel.scheduledAt)} />}
            {parcel.pickedUpAt && <Row label="Picked up" value={formatDateTime(parcel.pickedUpAt)} />}
            {parcel.deliveredAt && <Row label="Delivered" value={formatDateTime(parcel.deliveredAt)} />}
          </dl>
        </section>
      </div>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt>{label}</dt>
      <dd className="text-ink">{value}</dd>
    </div>
  );
}
