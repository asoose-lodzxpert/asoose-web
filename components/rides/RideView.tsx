"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, CircleX, CreditCard, KeyRound, Repeat, Search } from "lucide-react";
import { ApiError, toErrorMessage } from "@/lib/api/client";
import { ordersApi } from "@/lib/api/orders";
import { CANCELLABLE_RIDE_STATUSES, FINAL_RIDE_STATUSES, ridesApi, type Ride, type RideAddress } from "@/lib/api/rides";
import { formatDateTime, formatNaira } from "@/lib/format";
import { useLiveTracking } from "@/lib/realtime/live-tracking";
import { links, routes } from "@/lib/site";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/Alert";
import { BackButton } from "@/components/ui/BackButton";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Dialog } from "@/components/ui/Dialog";
import { PageSpinner } from "@/components/ui/Spinner";
import { NotFoundState } from "@/components/shop/NotFoundState";
import { LiveTripMap } from "@/components/maps/LiveTripMap";
import { addressLine, ParcelRoute, RiderCard } from "@/components/delivery/ParcelParts";
import { returnTripHref } from "./BookRideView";
import {
  awaitingCardPayment,
  awaitingPayOnArrival,
  CANCEL_REASONS,
  canGetPickupCode,
  driverApproaching,
  isRideCancelled,
  PAYMENT_LABEL,
  RIDE_STEPS,
  rideHeadline,
  rideStatusLabel,
  rideStatusTone,
  rideStepIndex,
} from "./ride-status";

const POLL_MS = 15_000;
const callbackUrl = () => `${window.location.origin}/ride/trip/`;

const notFound = <NotFoundState title="Ride not found" description="Find all your rides under My rides." />;

/** One ride. Paystack sends card payers back with `?reference=`; we verify it, then switch to `?id=`. */
export function RideView() {
  const params = useSearchParams();
  const reference = params.get("reference") ?? params.get("trxref");
  const id = params.get("id");
  if (reference && !id) return <VerifyPayment reference={reference} />;
  if (!id) return notFound;
  return <RideDetails id={id} />;
}

function VerifyPayment({ reference }: { reference: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data, isError } = useQuery({
    queryKey: ["verify-payment", reference],
    queryFn: () => ordersApi.verifyPayment(reference),
    retry: 2,
  });

  useEffect(() => {
    if (!data) return;
    void queryClient.invalidateQueries({ queryKey: ["rides"] });
    router.replace(data.rideId ? links.ride(data.rideId) : routes.rides);
  }, [data, router, queryClient]);

  if (isError) {
    return (
      <NotFoundState
        title="We couldn't confirm your payment"
        description="If you were charged, your ride will update shortly. Check My rides for its status."
      />
    );
  }
  return <PageSpinner label="Confirming your payment" />;
}

const toLatLng = (a: RideAddress | null) => (a ? { lat: a.latitude, lng: a.longitude } : null);
const toPoint = (a: RideAddress) => ({ latitude: a.latitude, longitude: a.longitude, address: addressLine(a) });

function RideDetails({ id }: { id: string }) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["ride", id],
    queryFn: ({ signal }) => ridesApi.get(id, signal),
    refetchInterval: (q) => (q.state.data && FINAL_RIDE_STATUSES.has(q.state.data.status) ? false : POLL_MS),
  });
  const ride = query.data;
  const final = ride ? FINAL_RIDE_STATUSES.has(ride.status) : false;

  // Socket: live driver position, plus a refetch whenever the ride changes.
  const { location, connected } = useLiveTracking("ride", id, {
    enabled: Boolean(ride) && !final,
    onChange: () => void queryClient.invalidateQueries({ queryKey: ["ride", id] }),
  });

  const [cancelling, setCancelling] = useState(false);

  if (query.error instanceof ApiError && [400, 403, 404].includes(query.error.status)) return notFound;
  if (query.isPending || !ride) return <PageSpinner />;

  const cancelled = isRideCancelled(ride.status);
  const step = rideStepIndex(ride.status);
  const searching = ["REQUESTED", "SEARCHING_DRIVER"].includes(ride.status) || (ride.status === "PENDING" && !awaitingCardPayment(ride));
  const scheduled = ride.status === "SCHEDULED" || ride.status === "DRIVER_ASSIGNED_SCHED";
  const showMap = !cancelled && ride.status !== "COMPLETED";
  const caption = driverApproaching(ride.status)
    ? ride.status === "ARRIVED"
      ? "Your driver is at the pickup"
      : "Driver approaching your pickup"
    : ride.status === "IN_PROGRESS"
      ? "On the way to your destination"
      : searching
        ? "Looking for drivers near your pickup"
        : undefined;

  return (
    <Container className="max-w-2xl py-8 sm:py-12">
      <title>{`Ride ${ride.trackingId} · Asoose`}</title>
      <BackButton fallbackHref={routes.rides} label="My rides" className="mb-3" />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href={routes.rides} className="text-sm font-medium text-slate-500 hover:text-ink">
            My rides
          </Link>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">{rideHeadline(ride)}</h1>
          <p className="mt-1 text-sm text-slate-500">
            <span className="font-mono font-medium text-ink">{ride.trackingId}</span> · {formatDateTime(ride.createdAt)}
          </p>
        </div>
        <span className={cn("mt-6 shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold", rideStatusTone(ride.status))}>
          {rideStatusLabel(ride.status)}
        </span>
      </div>

      <div className="mt-6 space-y-6">
        {awaitingCardPayment(ride) && (
          <PayPanel
            title="Payment not completed"
            text="We'll look for a driver once payment goes through."
            label={`Complete payment${ride.fare ? ` · ${formatNaira(ride.fare)}` : ""}`}
            start={() => ridesApi.retryPayment(ride.id, callbackUrl())}
          />
        )}

        {searching && (
          <div className="flex items-center gap-4 rounded-3xl bg-white p-5 ring-1 ring-slate-200/80">
            <span className="relative grid size-12 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600">
              <span className="absolute inset-0 animate-ping rounded-full bg-brand-200/60" aria-hidden />
              <Search className="relative size-5" aria-hidden />
            </span>
            <div>
              <p className="font-semibold text-ink">Finding your driver</p>
              <p className="text-sm text-slate-500">This usually takes a minute or two. You can keep this page open.</p>
            </div>
          </div>
        )}

        {scheduled && ride.scheduledAt && (
          <Alert tone="info">Pickup is scheduled for {formatDateTime(ride.scheduledAt)}. We&apos;ll assign a driver before then.</Alert>
        )}

        {cancelled && (
          <div className="flex gap-3 rounded-3xl bg-red-50 p-5 ring-1 ring-red-200">
            <CircleX className="size-6 shrink-0 text-red-600" aria-hidden />
            <div>
              <p className="font-semibold text-red-900">{rideStatusLabel(ride.status)}</p>
              {ride.cancelReason && <p className="mt-1 text-sm text-red-800">{ride.cancelReason}</p>}
            </div>
          </div>
        )}

        {showMap && (
          <LiveTripMap
            id="ride-map"
            pickup={toLatLng(ride.pickupAddress)}
            dropoff={toLatLng(ride.dropoffAddress)}
            vehicle={location}
            caption={caption}
            live={connected && Boolean(ride.driver)}
          />
        )}

        {ride.driver && !final && <RiderCard rider={ride.driver} showPhone title="Your driver" />}

        {awaitingPayOnArrival(ride) && (
          <PayPanel
            title="Pay on arrival"
            text="Pay the driver when you arrive, or pay by card now."
            label={`Pay by card${ride.fare ? ` · ${formatNaira(ride.fare)}` : ""}`}
            start={() => ridesApi.checkout(ride.id, callbackUrl())}
            tone="neutral"
          />
        )}

        {canGetPickupCode(ride) && <PickupCode rideId={ride.id} />}

        {!cancelled && <Steps current={step} />}

        <section className="rounded-3xl bg-white p-6 ring-1 ring-slate-200/80">
          <h2 className="mb-4 font-bold text-ink">Trip</h2>
          <ParcelRoute pickup={ride.pickupAddress} dropoff={ride.dropoffAddress} />
          <dl className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-600">
            {ride.vehicleType && <Row label="Vehicle" value={ride.vehicleType.charAt(0) + ride.vehicleType.slice(1).toLowerCase()} />}
            {ride.distance !== null && <Row label="Distance" value={`${ride.distance.toFixed(1)} km`} />}
            {ride.duration ? <Row label="Duration" value={`${ride.duration} min`} /> : null}
            {ride.scheduledAt && <Row label="Pickup time" value={formatDateTime(ride.scheduledAt)} />}
            {ride.bookedForOther && ride.passengerName && (
              <Row label="Passenger" value={[ride.passengerName, ride.passengerPhone ?? ride.passengerEmail].filter(Boolean).join(" · ")} />
            )}
            <div className="flex justify-between border-t border-slate-100 pt-3 text-base font-bold text-ink">
              <dt>Fare</dt>
              <dd>{ride.fare !== null ? formatNaira(ride.fare) : "—"}</dd>
            </div>
            <Row
              label="Payment"
              value={`${PAYMENT_LABEL[ride.paymentMethod ?? ""] ?? "—"}${(ride.paymentStatus ?? "").toUpperCase() === "COMPLETED" ? " · paid" : ""}`}
            />
          </dl>
        </section>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          {CANCELLABLE_RIDE_STATUSES.has(ride.status) && (
            <Button variant="ghost" className="text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => setCancelling(true)}>
              Cancel ride
            </Button>
          )}
          {ride.status === "COMPLETED" && ride.pickupAddress && ride.dropoffAddress && (
            <ButtonLink href={returnTripHref(toPoint(ride.dropoffAddress), toPoint(ride.pickupAddress))}>
              <Repeat className="size-4" aria-hidden />
              Book return trip
            </ButtonLink>
          )}
          <ButtonLink href={routes.ride} variant="secondary" className="sm:ml-auto">
            Book another ride
          </ButtonLink>
        </div>
      </div>

      <CancelRideDialog
        open={cancelling}
        rideId={ride.id}
        onClose={() => setCancelling(false)}
        onCancelled={(updated) => {
          setCancelling(false);
          queryClient.setQueryData(["ride", id], updated);
          void queryClient.invalidateQueries({ queryKey: ["ride", id] });
          void queryClient.invalidateQueries({ queryKey: ["rides"] });
          void queryClient.invalidateQueries({ queryKey: ["wallet"] });
        }}
      />
    </Container>
  );
}

function Steps({ current }: { current: number }) {
  return (
    <ol className="flex gap-1.5" aria-label="Ride progress">
      {RIDE_STEPS.map((item, index) => (
        <li key={item.key} className="flex-1" aria-current={index === current ? "step" : undefined}>
          <span
            className={cn(
              "block h-1.5 rounded-full",
              index < current ? "bg-brand-500" : index === current ? "animate-pulse bg-brand-500" : "bg-slate-200",
            )}
          />
          <span className={cn("mt-2 hidden text-xs sm:block", index === current ? "font-semibold text-ink" : "text-slate-400")}>
            {item.label}
          </span>
          <span className="sr-only">{item.label}{index < current ? " (done)" : ""}</span>
        </li>
      ))}
    </ol>
  );
}

function PayPanel({
  title,
  text,
  label,
  start,
  tone = "warning",
}: {
  title: string;
  text: string;
  label: string;
  start: () => Promise<{ authorizationUrl: string }>;
  tone?: "warning" | "neutral";
}) {
  const pay = useMutation({
    mutationFn: start,
    onSuccess: ({ authorizationUrl }) => window.location.assign(authorizationUrl),
  });
  return (
    <div
      className={cn(
        "rounded-3xl p-5 ring-1",
        tone === "warning" ? "bg-amber-50 ring-amber-200" : "bg-white ring-slate-200/80",
      )}
    >
      <p className={cn("font-semibold", tone === "warning" ? "text-amber-900" : "text-ink")}>{title}</p>
      <p className={cn("mt-1 text-sm", tone === "warning" ? "text-amber-800" : "text-slate-500")}>{text}</p>
      <Button variant="dark" className="mt-4" onClick={() => pay.mutate()} loading={pay.isPending || pay.isSuccess}>
        <CreditCard className="size-4" aria-hidden />
        {label}
      </Button>
      {pay.isError && (
        <Alert tone="error" className="mt-3">
          {toErrorMessage(pay.error)}
        </Alert>
      )}
    </div>
  );
}

function PickupCode({ rideId }: { rideId: string }) {
  const code = useMutation({ mutationFn: () => ridesApi.pickupCode(rideId) });
  const value = code.data?.pickupCode;
  return (
    <section className="flex flex-col gap-4 rounded-3xl bg-white p-6 ring-1 ring-slate-200/80 sm:flex-row sm:items-center">
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600">
        <KeyRound className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="font-bold text-ink">Pickup code</h2>
        <p className="text-sm text-slate-500">Show this to your driver when they arrive to start the ride.</p>
        {code.isError && <p className="mt-1 text-sm text-red-700">{toErrorMessage(code.error)}</p>}
      </div>
      {value ? (
        <p className="font-mono text-3xl font-bold tracking-[0.3em] text-ink" aria-live="polite">
          {value}
        </p>
      ) : (
        <Button variant="secondary" onClick={() => code.mutate()} loading={code.isPending}>
          Get pickup code
        </Button>
      )}
    </section>
  );
}

function CancelRideDialog({
  open,
  rideId,
  onClose,
  onCancelled,
}: {
  open: boolean;
  rideId: string;
  onClose: () => void;
  onCancelled: (ride: Ride) => void;
}) {
  const [choice, setChoice] = useState<string>(CANCEL_REASONS[0]);
  const [other, setOther] = useState("");
  const reason = choice === "Other" ? other.trim() : choice;
  const cancel = useMutation({
    mutationFn: () => ridesApi.cancel(rideId, reason.length >= 3 ? reason : undefined),
    onSuccess: onCancelled,
  });

  return (
    <Dialog open={open} onClose={onClose} labelledBy="cancel-ride-title">
      <div className="p-6">
        <h2 id="cancel-ride-title" className="text-lg font-bold text-ink">
          Cancel ride?
        </h2>
        <p className="mt-1 text-sm text-slate-500">Let us know why you are cancelling.</p>
        <fieldset className="mt-4 space-y-2">
          <legend className="sr-only">Reason</legend>
          {[...CANCEL_REASONS, "Other"].map((option) => (
            <label
              key={option}
              className={cn(
                "flex cursor-pointer items-center justify-between rounded-xl px-4 py-3 text-sm ring-1 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand-500",
                choice === option ? "bg-brand-50/60 font-semibold text-ink ring-2 ring-brand-500" : "text-slate-700 ring-slate-200 hover:bg-slate-50",
              )}
            >
              <input type="radio" name="cancel-reason" className="sr-only" checked={choice === option} onChange={() => setChoice(option)} />
              {option}
              {choice === option && <Check className="size-4 text-brand-600" aria-hidden />}
            </label>
          ))}
        </fieldset>
        {choice === "Other" && (
          <textarea
            value={other}
            onChange={(e) => setOther(e.target.value)}
            rows={3}
            maxLength={500}
            aria-label="Reason"
            placeholder="Tell us a bit more"
            className="mt-3 w-full resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm placeholder:text-slate-400 focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
          />
        )}
        {cancel.isError && (
          <Alert tone="error" className="mt-3">
            {toErrorMessage(cancel.error)}
          </Alert>
        )}
        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose} disabled={cancel.isPending}>
            Keep my ride
          </Button>
          <Button className="bg-red-600 shadow-red-600/30 hover:bg-red-700" onClick={() => cancel.mutate()} loading={cancel.isPending}>
            Cancel ride
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="shrink-0">{label}</dt>
      <dd className="min-w-0 text-right text-ink">{value}</dd>
    </div>
  );
}
