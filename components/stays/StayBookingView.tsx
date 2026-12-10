"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BedDouble, CircleX, CreditCard } from "lucide-react";
import { ApiError, toErrorMessage } from "@/lib/api/client";
import { ordersApi } from "@/lib/api/orders";
import { CANCELLABLE_BOOKING_STATUSES, staysApi, type StayBooking } from "@/lib/api/stays";
import { formatDateTime, formatDay, formatNaira } from "@/lib/format";
import { links, routes } from "@/lib/site";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/Alert";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Dialog } from "@/components/ui/Dialog";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { PageSpinner } from "@/components/ui/Spinner";
import { NotFoundState } from "@/components/shop/NotFoundState";
import { bookingStatusLabel, bookingStatusTone } from "./stay-utils";

const notFound = <NotFoundState title="Booking not found" description="Find all your bookings under My stays." />;

/** One stay booking. Paystack sends card payers back with `?reference=`. */
export function StayBookingView() {
  const params = useSearchParams();
  const reference = params.get("reference") ?? params.get("trxref");
  const id = params.get("id");
  if (reference && !id) return <VerifyPayment reference={reference} />;
  if (!id) return notFound;
  return <BookingDetails id={id} />;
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
    void queryClient.invalidateQueries({ queryKey: ["stay-bookings"] });
    router.replace(data.bookingId ? links.stayBooking(data.bookingId) : routes.stayBookings);
  }, [data, router, queryClient]);

  if (isError) {
    return (
      <NotFoundState
        title="We couldn't confirm your payment"
        description="If you were charged, your booking will update shortly. Check My stays for its status."
      />
    );
  }
  return <PageSpinner label="Confirming your payment" />;
}

function BookingDetails({ id }: { id: string }) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["stay-booking", id],
    queryFn: ({ signal }) => staysApi.booking(id, signal),
    // A card payment can settle a moment after the redirect.
    refetchInterval: (q) => (q.state.data?.status === "PENDING_PAYMENT" ? 10_000 : false),
  });
  const [cancelling, setCancelling] = useState(false);
  const pay = useMutation({
    mutationFn: () => staysApi.pay(id, `${window.location.origin}/stay/booking/`),
    onSuccess: ({ authorizationUrl }) => window.location.assign(authorizationUrl),
  });

  if (query.error instanceof ApiError && [400, 403, 404].includes(query.error.status)) return notFound;
  if (query.isPending || !query.data) return <PageSpinner />;
  const booking = query.data;
  const cancelled = ["CANCELLED", "REJECTED", "REFUNDED"].includes(booking.status);
  const unpaid = booking.status === "PENDING_PAYMENT" && booking.paymentMethod === "CARD";

  return (
    <Container className="max-w-2xl py-8 sm:py-12">
      <title>{`Booking ${booking.bookingNumber} · Asoose`}</title>
      <Link href={routes.stayBookings} className="text-sm font-medium text-slate-500 hover:text-ink">
        My stays
      </Link>
      <div className="mt-1 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {cancelled
              ? "Booking cancelled"
              : unpaid
                ? "Almost there"
                : booking.status === "CHECKED_OUT"
                  ? "Thanks for staying"
                  : "You're booked!"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            <span className="font-mono font-medium text-ink">{booking.bookingNumber}</span> · {formatDateTime(booking.createdAt)}
          </p>
        </div>
        <span className={cn("mt-1 shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold", bookingStatusTone(booking.status))}>
          {bookingStatusLabel(booking.status)}
        </span>
      </div>

      <div className="mt-6 space-y-6">
        {unpaid && (
          <div className="rounded-3xl bg-amber-50 p-5 ring-1 ring-amber-200">
            <p className="font-semibold text-amber-900">Payment not completed</p>
            <p className="mt-1 text-sm text-amber-800">Your room is held until payment goes through. Unpaid bookings are released after a while.</p>
            <Button variant="dark" className="mt-4" onClick={() => pay.mutate()} loading={pay.isPending || pay.isSuccess}>
              <CreditCard className="size-4" aria-hidden />
              Pay now · {formatNaira(booking.total)}
            </Button>
            {pay.isError && (
              <Alert tone="error" className="mt-3">
                {toErrorMessage(pay.error)}
              </Alert>
            )}
          </div>
        )}

        {cancelled && (
          <div className="flex gap-3 rounded-3xl bg-red-50 p-5 ring-1 ring-red-200">
            <CircleX className="size-6 shrink-0 text-red-600" aria-hidden />
            <div>
              <p className="font-semibold text-red-900">{bookingStatusLabel(booking.status)}</p>
              {booking.cancellationReason && <p className="mt-1 text-sm text-red-800">{booking.cancellationReason}</p>}
            </div>
          </div>
        )}

        <section className="rounded-3xl bg-white p-6 ring-1 ring-slate-200/80">
          <div className="flex gap-4">
            <RemoteImage src={booking.propertyImage} alt="" className="size-20 shrink-0 rounded-2xl" />
            <div className="min-w-0">
              <Link href={links.stay(booking.propertyId)} className="font-semibold text-ink hover:text-brand-700">
                {booking.propertyName}
              </Link>
              <p className="text-sm text-slate-600">
                {booking.roomTypeName}
                {booking.unitsBooked > 1 ? ` × ${booking.unitsBooked}` : ""}
              </p>
            </div>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5 text-sm sm:grid-cols-4">
            <Fact label="Check-in" value={formatDay(booking.checkIn)} />
            <Fact label="Check-out" value={formatDay(booking.checkOut)} />
            <Fact label="Nights" value={String(booking.nights)} />
            <Fact label="Guests" value={String(booking.guests)} />
          </dl>
          {booking.specialRequests && (
            <p className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">Special requests: {booking.specialRequests}</p>
          )}
        </section>

        <section className="rounded-3xl bg-white p-6 ring-1 ring-slate-200/80">
          <h2 className="font-bold text-ink">Payment</h2>
          <dl className="mt-4 space-y-2 text-sm text-slate-600">
            <Row label={`${formatNaira(booking.pricePerNight)} × ${booking.nights} ${booking.nights === 1 ? "night" : "nights"}${booking.unitsBooked > 1 ? ` × ${booking.unitsBooked}` : ""}`} value={formatNaira(booking.subtotal)} />
            <Row label="Service fee" value={formatNaira(booking.serviceFee)} />
            <div className="flex justify-between border-t border-slate-100 pt-3 text-base font-bold text-ink">
              <dt>Total</dt>
              <dd>{formatNaira(booking.total)}</dd>
            </div>
            <Row
              label="Paid with"
              value={`${booking.paymentMethod === "WALLET" ? "Asoose wallet" : "Card"} · ${booking.paymentStatus === "COMPLETED" ? "paid" : booking.paymentStatus.toLowerCase()}`}
            />
          </dl>
        </section>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          {CANCELLABLE_BOOKING_STATUSES.has(booking.status) && (
            <Button variant="ghost" className="text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => setCancelling(true)}>
              Cancel booking
            </Button>
          )}
          <ButtonLink href={routes.stays} variant="secondary" className="sm:ml-auto">
            <BedDouble className="size-4" aria-hidden />
            Browse stays
          </ButtonLink>
        </div>
      </div>

      <CancelBookingDialog
        open={cancelling}
        booking={booking}
        onClose={() => setCancelling(false)}
        onCancelled={(updated) => {
          setCancelling(false);
          queryClient.setQueryData(["stay-booking", id], updated);
          void queryClient.invalidateQueries({ queryKey: ["stay-booking", id] });
          void queryClient.invalidateQueries({ queryKey: ["stay-bookings"] });
          void queryClient.invalidateQueries({ queryKey: ["wallet"] });
        }}
      />
    </Container>
  );
}

function CancelBookingDialog({
  open,
  booking,
  onClose,
  onCancelled,
}: {
  open: boolean;
  booking: StayBooking;
  onClose: () => void;
  onCancelled: (booking: StayBooking) => void;
}) {
  const [reason, setReason] = useState("");
  const cancel = useMutation({
    mutationFn: () => staysApi.cancel(booking.id, reason.trim() || undefined),
    onSuccess: onCancelled,
  });
  const paid = booking.paymentStatus === "COMPLETED";
  return (
    <Dialog open={open} onClose={onClose} labelledBy="cancel-booking-title">
      <div className="p-6">
        <h2 id="cancel-booking-title" className="text-lg font-bold text-ink">
          Cancel booking?
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          {paid
            ? booking.paymentMethod === "WALLET"
              ? "The full amount goes straight back to your Asoose wallet."
              : "You paid by card, so our team will refund you."
            : "Your room will be released."}
        </p>
        <label className="mt-4 block text-sm font-medium text-slate-700" htmlFor="cancel-booking-reason">
          Reason (optional)
        </label>
        <textarea
          id="cancel-booking-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={3}
          maxLength={500}
          placeholder="e.g. My plans changed"
          className="mt-1.5 w-full resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm placeholder:text-slate-400 focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
        />
        {cancel.isError && (
          <Alert tone="error" className="mt-3">
            {toErrorMessage(cancel.error)}
          </Alert>
        )}
        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose} disabled={cancel.isPending}>
            Keep booking
          </Button>
          <Button className="bg-red-600 shadow-red-600/30 hover:bg-red-700" onClick={() => cancel.mutate()} loading={cancel.isPending}>
            Cancel booking
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-slate-400">{label}</dt>
      <dd className="font-medium text-ink">{value}</dd>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt>{label}</dt>
      <dd className="text-right text-ink">{value}</dd>
    </div>
  );
}
