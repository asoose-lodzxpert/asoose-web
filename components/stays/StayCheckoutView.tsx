"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CreditCard, Wallet } from "lucide-react";
import { walletApi } from "@/lib/api/addresses";
import { toErrorMessage } from "@/lib/api/client";
import { staysApi } from "@/lib/api/stays";
import { formatDay, formatNaira } from "@/lib/format";
import { links, routes } from "@/lib/site";
import { Alert } from "@/components/ui/Alert";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ChoiceCard, Section } from "@/components/ui/ChoiceCard";
import { Container } from "@/components/ui/Container";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { Skeleton } from "@/components/ui/Skeleton";
import { readDates, readGuests } from "./stay-utils";

/** Rendered inside <RequireAuth>. `?room=&in=&out=&guests=&units=` come from the stay page. */
export function StayCheckoutView() {
  const params = useSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const roomTypeId = params.get("room") ?? "";
  const dates = readDates(params);
  const guests = readGuests(params);
  const units = Math.max(1, Math.min(10, Number(params.get("units")) || 1));
  const valid = Boolean(roomTypeId && dates.checkIn && dates.checkOut);
  const request = { roomTypeId, checkIn: dates.checkIn!, checkOut: dates.checkOut!, guests, unitsBooked: units };

  const quote = useQuery({
    queryKey: ["stay-quote", request],
    queryFn: ({ signal }) => staysApi.quote(request, signal),
    enabled: valid,
    retry: false,
  });
  const property = useQuery({
    queryKey: ["stay", quote.data?.propertyId, "summary"],
    queryFn: ({ signal }) => staysApi.property(quote.data!.propertyId, {}, signal),
    enabled: Boolean(quote.data?.propertyId),
  });
  const wallet = useQuery({ queryKey: ["wallet"], queryFn: ({ signal }) => walletApi.get(signal) });

  const [chosen, setChosen] = useState<"WALLET" | "CARD" | null>(null);
  const [requests, setRequests] = useState("");
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const attempt = useRef<{ signature: string; key: string } | null>(null);

  const total = quote.data?.total;
  const balance = wallet.data?.availableBalance ?? 0;
  const walletCovers = total !== undefined && balance >= total;
  const method = chosen ?? (walletCovers ? "WALLET" : "CARD");

  if (!valid) {
    return (
      <Container className="flex flex-col items-center py-24 text-center">
        <h1 className="text-2xl font-bold text-ink">Choose a room first</h1>
        <p className="mt-2 text-slate-500">Pick a place, your dates and a room, then come back to book.</p>
        <ButtonLink href={routes.stays} className="mt-6">
          Browse stays
        </ButtonLink>
      </Container>
    );
  }

  const blocker = quote.isError
    ? toErrorMessage(quote.error)
    : method === "WALLET" && total !== undefined && !walletCovers
      ? "Your wallet balance is too low. Pay by card instead."
      : null;

  async function place() {
    if (!quote.data || blocker) return;
    const body = { ...request, specialRequests: requests.trim() || undefined, paymentMethod: method };
    const signature = JSON.stringify(body);
    if (attempt.current?.signature !== signature) attempt.current = { signature, key: crypto.randomUUID() };
    setPlacing(true);
    setError(null);
    try {
      const result = await staysApi.book({
        ...body,
        idempotencyKey: attempt.current.key,
        callbackUrl: `${window.location.origin}/stay/booking/`,
      });
      void queryClient.invalidateQueries({ queryKey: ["wallet"] });
      void queryClient.invalidateQueries({ queryKey: ["stay-bookings"] });
      if (result.authorizationUrl) {
        window.location.assign(result.authorizationUrl);
        return;
      }
      router.replace(links.stayBooking(result.booking.id));
    } catch (err) {
      setError(toErrorMessage(err));
      setPlacing(false);
    }
  }

  const q = quote.data;
  const label = `Confirm booking${total !== undefined ? ` · ${formatNaira(total)}` : ""}`;

  return (
    <Container className="py-6 pb-40 sm:py-10 lg:pb-16">
      <button
        type="button"
        onClick={() => router.back()}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-ink"
      >
        <ArrowLeft className="size-4" aria-hidden /> Back to the stay
      </button>
      <h1 className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl">Confirm booking</h1>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div className="min-w-0 space-y-6">
          <Section title="Your stay">
            {!q ? (
              quote.isError ? (
                <Alert tone="error">{toErrorMessage(quote.error)}</Alert>
              ) : (
                <Skeleton className="h-24 w-full rounded-2xl" />
              )
            ) : (
              <div className="flex gap-4">
                <RemoteImage src={property.data?.image ?? property.data?.images[0]} alt="" className="size-20 shrink-0 rounded-2xl sm:size-24" />
                <div className="min-w-0">
                  {property.data ? (
                    <Link href={links.stay(property.data.id, { in: q.checkIn, out: q.checkOut, guests })} className="font-semibold text-ink hover:text-brand-700">
                      {q.propertyName}
                    </Link>
                  ) : (
                    <p className="font-semibold text-ink">{q.propertyName}</p>
                  )}
                  <p className="text-sm text-slate-600">
                    {q.roomTypeName}
                    {q.unitsBooked > 1 ? ` × ${q.unitsBooked}` : ""}
                  </p>
                  <dl className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-4">
                    <Fact label="Check-in" value={formatDay(q.checkIn)} />
                    <Fact label="Check-out" value={formatDay(q.checkOut)} />
                    <Fact label="Nights" value={String(q.nights)} />
                    <Fact label="Guests" value={String(q.guests)} />
                  </dl>
                </div>
              </div>
            )}
          </Section>

          <Section title="Pay with">
            <div className="space-y-3" role="radiogroup" aria-label="Payment method">
              <ChoiceCard
                name="payment"
                checked={method === "WALLET"}
                onChange={() => setChosen("WALLET")}
                icon={<Wallet className="size-5" aria-hidden />}
                title="Asoose wallet"
                description={wallet.isPending ? "Checking balance…" : `Balance ${formatNaira(balance)}`}
                note={total !== undefined && !walletCovers ? "Not enough to cover this booking" : undefined}
                disabled={total !== undefined && !walletCovers}
              />
              <ChoiceCard
                name="payment"
                checked={method === "CARD"}
                onChange={() => setChosen("CARD")}
                icon={<CreditCard className="size-5" aria-hidden />}
                title="Card, transfer or USSD"
                description="Pay securely with Paystack"
              />
            </div>
          </Section>

          <Section title="Special requests (optional)">
            <textarea
              value={requests}
              onChange={(e) => setRequests(e.target.value)}
              maxLength={1000}
              rows={3}
              aria-label="Special requests"
              placeholder="e.g. late check-in around 10pm, ground floor room"
              className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm placeholder:text-slate-400 focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
            />
          </Section>
        </div>

        <aside className="rounded-3xl bg-white p-6 ring-1 ring-slate-200/80 lg:sticky lg:top-24">
          <h2 className="font-bold text-ink">Price details</h2>
          {!q ? (
            quote.isError ? (
              <p className="mt-3 text-sm text-red-700">Could not calculate the booking total.</p>
            ) : (
              <Skeleton className="mt-4 h-28 w-full" />
            )
          ) : (
            <dl className="mt-4 space-y-2 text-sm text-slate-600">
              <Row label="Price per night" value={formatNaira(q.pricePerNight)} />
              <Row label={`${q.nights} ${q.nights === 1 ? "night" : "nights"}${q.unitsBooked > 1 ? ` × ${q.unitsBooked} rooms` : ""}`} value={formatNaira(q.subtotal)} />
              <Row label="Service fee" value={formatNaira(q.serviceFee)} />
              <div className="flex justify-between border-t border-slate-100 pt-3 text-base font-bold text-ink">
                <dt>Total</dt>
                <dd>{formatNaira(q.total)}</dd>
              </div>
            </dl>
          )}
          {(error || blocker) && (
            <Alert tone={error ? "error" : "info"} className="mt-5">
              {error ?? blocker}
            </Alert>
          )}
          <Button fullWidth size="lg" className="mt-5 hidden lg:flex" onClick={() => void place()} loading={placing} disabled={!q || Boolean(blocker)}>
            {label}
          </Button>
          <p className="mt-3 text-xs text-slate-500">You can cancel from your booking page before check-in.</p>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 p-4 backdrop-blur lg:hidden">
        <Button fullWidth size="lg" onClick={() => void place()} loading={placing} disabled={!q || Boolean(blocker)}>
          {label}
        </Button>
      </div>
    </Container>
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
      <dd className="text-ink">{value}</dd>
    </div>
  );
}
