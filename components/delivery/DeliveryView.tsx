"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, CircleX, CreditCard, KeyRound, Package, Send } from "lucide-react";
import { ApiError, toErrorMessage } from "@/lib/api/client";
import { ordersApi } from "@/lib/api/orders";
import {
  CANCELLABLE_PARCEL_STATUSES,
  FINAL_PARCEL_STATUSES,
  parcelsApi,
  type Parcel,
  type ParcelAddress,
} from "@/lib/api/parcels";
import { formatDateTime, formatNaira } from "@/lib/format";
import { links, routes } from "@/lib/site";
import { Alert } from "@/components/ui/Alert";
import { BackButton } from "@/components/ui/BackButton";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Dialog } from "@/components/ui/Dialog";
import { PageSpinner } from "@/components/ui/Spinner";
import { NotFoundState } from "@/components/shop/NotFoundState";
import { LiveTripMap } from "@/components/maps/LiveTripMap";
import { useLiveTracking } from "@/lib/realtime/live-tracking";
import { addressLine, ParcelRoute, ParcelStatusBadge, ParcelTimeline, RiderCard, ShareTrackingButton } from "./ParcelParts";
import { isCancelled, parcelStatusLabel, parcelStepIndex, sizeLabel } from "./parcel-status";

const POLL_MS = 15_000;

const notFound = (
  <NotFoundState title="Delivery not found" description="Find all your deliveries under My deliveries." />
);

/**
 * One delivery (`?id=`) or several paid together (`?batch=`). Paystack sends
 * card payers back with `?reference=`; we verify it, then switch URLs.
 */
export function DeliveryView() {
  const searchParams = useSearchParams();
  const reference = searchParams.get("reference") ?? searchParams.get("trxref");
  const id = searchParams.get("id");
  const batchId = searchParams.get("batch");

  if (reference && !id && !batchId) return <VerifyPayment reference={reference} />;
  if (id) return <ParcelDetails id={id} />;
  if (batchId) return <BatchDetails batchId={batchId} />;
  return notFound;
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
    void queryClient.invalidateQueries({ queryKey: ["parcels"] });
    router.replace(
      data.batchId ? links.deliveryBatch(data.batchId) : data.parcelId ? links.delivery(data.parcelId) : routes.deliveries,
    );
  }, [data, router, queryClient]);

  if (isError) {
    return (
      <NotFoundState
        title="We couldn't confirm your payment"
        description="If you were charged, your delivery will update shortly. Check My deliveries for its status."
      />
    );
  }
  return <PageSpinner label="Confirming your payment" />;
}

const unpaidCard = (p: { paymentMethod: string | null; paymentStatus: string | null }) =>
  p.paymentMethod === "CARD" && (p.paymentStatus ?? "").toUpperCase() === "PENDING";

const toLatLng = (a: ParcelAddress | null) => (a ? { lat: a.latitude, lng: a.longitude } : null);

function ParcelDetails({ id }: { id: string }) {
  const queryClient = useQueryClient();
  const { data: parcel, error, isPending } = useQuery({
    queryKey: ["parcel", id],
    queryFn: ({ signal }) => parcelsApi.get(id, signal),
    refetchInterval: (query) =>
      query.state.data && FINAL_PARCEL_STATUSES.has(query.state.data.status) ? false : POLL_MS,
  });
  const [cancelling, setCancelling] = useState(false);
  const live = Boolean(parcel) && !(parcel && FINAL_PARCEL_STATUSES.has(parcel.status));
  const tracking = live && Boolean(parcel?.rider);
  // Socket: live rider position, plus a refetch whenever the delivery changes
  // (joined before a rider is assigned, so the assignment itself arrives live).
  const { location, connected } = useLiveTracking("parcel", id, {
    enabled: live,
    onChange: () => void queryClient.invalidateQueries({ queryKey: ["parcel", id] }),
  });

  if (error instanceof ApiError && [400, 403, 404].includes(error.status)) return notFound;
  if (isPending || !parcel) return <PageSpinner />;

  const cancelled = isCancelled(parcel.status);
  const step = parcelStepIndex(parcel.status);
  const final = FINAL_PARCEL_STATUSES.has(parcel.status);
  const awaitingPayment = unpaidCard(parcel) && !cancelled;

  return (
    <Container className="max-w-2xl py-8 sm:py-12">
      <title>{`Delivery ${parcel.trackingId} · Asoose`}</title>
      <BackButton fallbackHref={routes.deliveries} label="My deliveries" className="mb-3" />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href={routes.deliveries} className="text-sm font-medium text-slate-500 hover:text-ink">
            My deliveries
          </Link>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {cancelled
              ? "Delivery cancelled"
              : parcel.status === "DELIVERED"
                ? "Delivered!"
                : awaitingPayment
                  ? "Almost there"
                  : parcelStatusLabel(parcel.status)}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Tracking ID <span className="font-mono font-medium text-ink">{parcel.trackingId}</span> ·{" "}
            {formatDateTime(parcel.createdAt)}
          </p>
        </div>
        <ParcelStatusBadge status={parcel.status} className="mt-6" />
      </div>

      {parcel.batchId && (
        <Link
          href={links.deliveryBatch(parcel.batchId)}
          className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
        >
          Part of a multi-drop-off booking <ChevronRight className="size-4" aria-hidden />
        </Link>
      )}

      {awaitingPayment && (
        <CompletePayment
          className="mt-6"
          amount={parcel.batchId ? undefined : (parcel.fare ?? undefined)}
          batch={Boolean(parcel.batchId)}
          start={() =>
            parcel.batchId
              ? parcelsApi.retryBatchPayment(parcel.batchId, `${window.location.origin}/delivery/`)
              : parcelsApi.retryPayment(parcel.id, `${window.location.origin}/delivery/`)
          }
        />
      )}

      <div className="mt-6 space-y-6">
        {cancelled ? (
          <div className="flex gap-3 rounded-3xl bg-red-50 p-5 ring-1 ring-red-200">
            <CircleX className="size-6 shrink-0 text-red-600" aria-hidden />
            <div>
              <p className="font-semibold text-red-900">{parcelStatusLabel(parcel.status)}</p>
              {parcel.cancelReason && <p className="mt-1 text-sm text-red-800">{parcel.cancelReason}</p>}
              {parcel.cancelledAt && (
                <p className="mt-1 text-xs text-red-700">{formatDateTime(parcel.cancelledAt)}</p>
              )}
            </div>
          </div>
        ) : (
          <ParcelTimeline current={step} scheduledAt={parcel.scheduledAt} />
        )}

        {tracking && (
          <LiveTripMap
            id="parcel-map"
            pickup={toLatLng(parcel.pickupAddress)}
            dropoff={toLatLng(parcel.dropoffAddress)}
            vehicle={location}
            vehicleKind="bike"
            caption={location ? "Your rider" : "Waiting for your rider's location"}
            live={connected}
          />
        )}

        {parcel.rider && !final && <RiderCard rider={parcel.rider} showPhone />}

        {!final && !awaitingPayment && <ConfirmationCode parcelId={parcel.id} />}

        <section className="rounded-3xl bg-white p-6 ring-1 ring-slate-200/80">
          <h2 className="mb-4 font-bold text-ink">Route</h2>
          <ParcelRoute
            pickup={parcel.pickupAddress}
            dropoff={parcel.dropoffAddress}
            pickupNote={parcel.senderName ? `${parcel.senderName} · ${parcel.senderPhone ?? ""}` : undefined}
            dropoffNote={`${parcel.recipientName} · ${parcel.recipientPhone}`}
          />
        </section>

        <section className="rounded-3xl bg-white p-6 ring-1 ring-slate-200/80">
          <h2 className="font-bold text-ink">Details</h2>
          <dl className="mt-4 space-y-2 text-sm text-slate-600">
            <Row label="Size" value={sizeLabel(parcel.size)} />
            {parcel.description && <Row label="Contents" value={parcel.description} />}
            {parcel.scheduledAt && <Row label="Pickup time" value={formatDateTime(parcel.scheduledAt)} />}
            {parcel.distance !== null && <Row label="Distance" value={`${parcel.distance.toFixed(1)} km`} />}
            {parcel.pickedUpAt && <Row label="Picked up" value={formatDateTime(parcel.pickedUpAt)} />}
            {parcel.deliveredAt && <Row label="Delivered" value={formatDateTime(parcel.deliveredAt)} />}
            <div className="flex justify-between border-t border-slate-100 pt-3 text-base font-bold text-ink">
              <dt>Delivery fee</dt>
              <dd>{parcel.fare !== null ? formatNaira(parcel.fare) : "—"}</dd>
            </div>
            <Row
              label="Paid with"
              value={`${parcel.paymentMethod === "WALLET" ? "Asoose wallet" : parcel.paymentMethod === "CASH" ? "Cash" : "Card"}${
                unpaidCard(parcel) ? " · not paid yet" : ""
              }`}
            />
          </dl>
        </section>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          {!cancelled && <ShareTrackingButton trackingId={parcel.trackingId} />}
          {CANCELLABLE_PARCEL_STATUSES.has(parcel.status) && (
            <Button variant="ghost" className="text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => setCancelling(true)}>
              Cancel delivery
            </Button>
          )}
          <ButtonLink href={routes.send} variant="secondary" className="sm:ml-auto">
            <Send className="size-4" aria-hidden />
            Send another
          </ButtonLink>
        </div>
      </div>

      <CancelDialog
        open={cancelling}
        parcelId={parcel.id}
        onClose={() => setCancelling(false)}
        onCancelled={(updated) => {
          setCancelling(false);
          queryClient.setQueryData(["parcel", id], updated);
          void queryClient.invalidateQueries({ queryKey: ["parcel", id] });
          void queryClient.invalidateQueries({ queryKey: ["parcels"] });
          void queryClient.invalidateQueries({ queryKey: ["wallet"] });
        }}
      />
    </Container>
  );
}

function BatchDetails({ batchId }: { batchId: string }) {
  const { data, error, isPending } = useQuery({
    queryKey: ["parcel-batch", batchId],
    queryFn: ({ signal }) => parcelsApi.getBatch(batchId, signal),
    refetchInterval: (query) =>
      query.state.data?.parcels.every((p) => FINAL_PARCEL_STATUSES.has(p.status)) ? false : POLL_MS,
  });

  if (error instanceof ApiError && [400, 403, 404].includes(error.status)) return notFound;
  if (isPending || !data) return <PageSpinner />;

  const { batch, parcels } = data;
  const awaitingPayment =
    unpaidCard({ paymentMethod: batch.paymentMethod, paymentStatus: batch.paymentStatus }) &&
    parcels.some((p) => !isCancelled(p.status));
  const pickup = parcels[0]?.pickupAddress ?? null;

  return (
    <Container className="max-w-2xl py-8 sm:py-12">
      <title>{`${batch.parcelCount} deliveries · Asoose`}</title>
      <Link href={routes.deliveries} className="text-sm font-medium text-slate-500 hover:text-ink">
        My deliveries
      </Link>
      <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
        {awaitingPayment ? "Almost there" : `${batch.parcelCount} deliveries booked`}
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        {formatDateTime(batch.createdAt)} · {formatNaira(batch.totalFare)} ·{" "}
        {batch.paymentMethod === "WALLET" ? "Asoose wallet" : "Card"}
      </p>

      {awaitingPayment && (
        <CompletePayment
          className="mt-6"
          amount={batch.totalFare}
          batch
          start={() => parcelsApi.retryBatchPayment(batch.id, `${window.location.origin}/delivery/`)}
        />
      )}

      <section className="mt-6 rounded-3xl bg-white p-6 ring-1 ring-slate-200/80">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Pickup for all</p>
        <p className="mt-0.5 text-sm font-medium text-ink">{addressLine(pickup)}</p>
      </section>

      <ul className="mt-4 space-y-3">
        {parcels.map((parcel, index) => (
          <li key={parcel.id}>
            <Link
              href={links.delivery(parcel.id)}
              className="flex items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-slate-200/80 transition-shadow hover:shadow-lg hover:shadow-ink/5"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-sm font-bold text-brand-600">
                {index + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate font-semibold text-ink">{parcel.recipientName}</span>
                  <ParcelStatusBadge status={parcel.status} />
                </span>
                <span className="mt-0.5 block truncate text-sm text-slate-500">{addressLine(parcel.dropoffAddress)}</span>
                <span className="block text-xs text-slate-400">
                  {sizeLabel(parcel.size)}
                  {parcel.fare !== null && ` · ${formatNaira(parcel.fare)}`} · {parcel.trackingId}
                </span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-slate-400" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-center text-sm text-slate-500">
        Each package gets its own rider. Open one to see its rider, code and tracking link.
      </p>
    </Container>
  );
}

function CompletePayment({
  amount,
  batch,
  start,
  className,
}: {
  amount?: number;
  batch: boolean;
  start: () => Promise<{ authorizationUrl: string }>;
  className?: string;
}) {
  const pay = useMutation({
    mutationFn: start,
    onSuccess: ({ authorizationUrl }) => window.location.assign(authorizationUrl),
  });
  return (
    <div className={`rounded-3xl bg-amber-50 p-5 ring-1 ring-amber-200 ${className ?? ""}`}>
      <p className="font-semibold text-amber-900">Payment not completed</p>
      <p className="mt-1 text-sm text-amber-800">
        {batch
          ? "We'll look for riders once the payment for all drop-offs goes through."
          : "We'll look for a rider once payment goes through."}
      </p>
      <Button variant="dark" className="mt-4" onClick={() => pay.mutate()} loading={pay.isPending || pay.isSuccess}>
        <CreditCard className="size-4" aria-hidden />
        {batch ? "Pay for all drop-offs" : "Complete payment"}
        {amount !== undefined && ` · ${formatNaira(amount)}`}
      </Button>
      {pay.isError && (
        <Alert tone="error" className="mt-3">
          {toErrorMessage(pay.error)}
        </Alert>
      )}
    </div>
  );
}

function ConfirmationCode({ parcelId }: { parcelId: string }) {
  const code = useMutation({ mutationFn: () => parcelsApi.confirmationCode(parcelId) });
  const value = code.data?.confirmationCode;

  return (
    <section className="flex flex-col gap-4 rounded-3xl bg-white p-6 ring-1 ring-slate-200/80 sm:flex-row sm:items-center">
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600">
        <KeyRound className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="font-bold text-ink">Confirmation code</h2>
        <p className="text-sm text-slate-500">Share this code with the rider to confirm delivery.</p>
        {code.isError && <p className="mt-1 text-sm text-red-700">{toErrorMessage(code.error)}</p>}
        {code.isSuccess && !value && (
          <p className="mt-1 text-sm text-slate-500">No code is needed for this delivery yet.</p>
        )}
      </div>
      {value ? (
        <p className="font-mono text-3xl font-bold tracking-[0.3em] text-ink" aria-live="polite">
          {value}
        </p>
      ) : (
        <Button variant="secondary" onClick={() => code.mutate()} loading={code.isPending}>
          Show code
        </Button>
      )}
    </section>
  );
}

function CancelDialog({
  open,
  parcelId,
  onClose,
  onCancelled,
}: {
  open: boolean;
  parcelId: string;
  onClose: () => void;
  onCancelled: (parcel: Parcel) => void;
}) {
  const [reason, setReason] = useState("");
  const cancel = useMutation({
    mutationFn: () => parcelsApi.cancel(parcelId, reason.trim().length >= 3 ? reason.trim() : undefined),
    onSuccess: onCancelled,
  });

  return (
    <Dialog open={open} onClose={onClose} labelledBy="cancel-delivery-title">
      <div className="p-6">
        <span className="grid size-11 place-items-center rounded-full bg-red-50 text-red-600">
          <Package className="size-5" aria-hidden />
        </span>
        <h2 id="cancel-delivery-title" className="mt-4 text-lg font-bold text-ink">
          Cancel this delivery?
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Wallet payments go straight back to your wallet. If you paid by card, our team will refund you.
        </p>
        <label className="mt-4 block text-sm font-medium text-slate-700" htmlFor="cancel-reason">
          Reason (optional)
        </label>
        <textarea
          id="cancel-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={3}
          maxLength={500}
          placeholder="e.g. I booked the wrong address"
          className="mt-1.5 w-full resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm placeholder:text-slate-400 focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
        />
        {cancel.isError && (
          <Alert tone="error" className="mt-3">
            {toErrorMessage(cancel.error)}
          </Alert>
        )}
        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose} disabled={cancel.isPending}>
            Keep it
          </Button>
          <Button
            className="bg-red-600 shadow-red-600/30 hover:bg-red-700"
            onClick={() => cancel.mutate()}
            loading={cancel.isPending}
          >
            Cancel delivery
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

