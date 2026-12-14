"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Banknote,
  CalendarClock,
  Car,
  CircleDot,
  CreditCard,
  History,
  MapPin,
  RefreshCw,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import { walletApi } from "@/lib/api/addresses";
import { ApiError, toErrorMessage } from "@/lib/api/client";
import { ridesApi, type RidePaymentMethod, type RidePoint } from "@/lib/api/rides";
import { formatNaira, toLocalInput } from "@/lib/format";
import { links, routes } from "@/lib/site";
import { cn } from "@/lib/utils";
import { isValidPhone } from "@/lib/delivery/use-send-parcel";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ChoiceCard, Section } from "@/components/ui/ChoiceCard";
import { BackButton } from "@/components/ui/BackButton";
import { Container } from "@/components/ui/Container";
import { Skeleton } from "@/components/ui/Skeleton";
import { TextField } from "@/components/ui/TextField";
import { PlacePickerDialog } from "@/components/delivery/PlacePickerDialog";
import { surchargeNote } from "@/components/delivery/parcel-status";

/** The app books cars only for now. */
const VEHICLE = "CAR";

/** `?plat=&plng=&paddr=` style prefill, used by "Book return trip". */
function placeFromParams(params: URLSearchParams, prefix: "p" | "d"): RidePoint | null {
  const lat = Number(params.get(`${prefix}lat`));
  const lng = Number(params.get(`${prefix}lng`));
  const address = params.get(`${prefix}addr`) ?? "";
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) return null;
  return { latitude: lat, longitude: lng, address };
}

export function returnTripHref(from: RidePoint, to: RidePoint): string {
  const q = new URLSearchParams({
    plat: String(from.latitude),
    plng: String(from.longitude),
    paddr: from.address,
    dlat: String(to.latitude),
    dlng: String(to.longitude),
    daddr: to.address,
  });
  return `/ride/?${q.toString()}`;
}

/** Rendered inside <RequireAuth>: fares need a signed-in customer. */
export function BookRideView() {
  const router = useRouter();
  const params = useSearchParams();
  const queryClient = useQueryClient();

  const [pickup, setPickup] = useState<RidePoint | null>(() => placeFromParams(params, "p"));
  const [dropoff, setDropoff] = useState<RidePoint | null>(() => placeFromParams(params, "d"));
  const [picking, setPicking] = useState<"pickup" | "dropoff" | null>(null);
  const [chosenMethod, setChosenMethod] = useState<RidePaymentMethod | null>(null);
  const [forOther, setForOther] = useState(false);
  const [passenger, setPassenger] = useState({ name: "", phone: "", email: "" });
  const [scheduling, setScheduling] = useState(false);
  const [scheduledAt, setScheduledAt] = useState("");
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // One key per distinct booking attempt, so a double click or a retry can't book twice.
  const attempt = useRef<{ signature: string; key: string } | null>(null);

  const routeReady = pickup !== null && dropoff !== null;
  const quoteKey = [
    "ride-quote",
    routeReady ? [pickup.latitude, pickup.longitude, dropoff.latitude, dropoff.longitude, VEHICLE] : null,
  ];
  const quote = useQuery({
    queryKey: quoteKey,
    queryFn: ({ signal }) => ridesApi.estimate({ pickup: pickup!, dropoff: dropoff!, vehicleType: VEHICLE }, signal),
    enabled: routeReady,
    placeholderData: keepPreviousData,
    retry: false,
    staleTime: 60_000,
  });
  const quoteCurrent = routeReady && quote.isSuccess && !quote.isPlaceholderData && !quote.isFetching;
  const fare = quote.data?.fare;

  const wallet = useQuery({ queryKey: ["wallet"], queryFn: ({ signal }) => walletApi.get(signal) });
  const balance = wallet.data?.availableBalance ?? 0;
  const walletCovers = fare !== undefined && balance >= fare;
  const method: RidePaymentMethod = chosenMethod ?? (walletCovers ? "WALLET" : "CARD");

  function blocker(): string | null {
    if (!routeReady) return "Set the pickup and drop-off locations.";
    if (quote.isError && !quote.isFetching) return "Refresh the fare before booking.";
    if (!quoteCurrent) return "Hold on while we get the fare.";
    if (method === "WALLET" && !walletCovers) return "Your wallet balance is too low. Choose another way to pay.";
    if (forOther) {
      if (passenger.name.trim().length < 2) return "Enter the passenger's name.";
      const phone = passenger.phone.trim();
      const email = passenger.email.trim();
      if (!phone && !email) return "Enter the passenger's phone number or email.";
      if (phone && !isValidPhone(phone)) return "Enter a valid passenger phone number.";
      if (email && !/^\S+@\S+\.\S+$/.test(email)) return "Enter a valid passenger email.";
    }
    if (scheduling) {
      const at = new Date(scheduledAt);
      if (!scheduledAt || Number.isNaN(at.getTime()) || at.getTime() <= Date.now()) {
        return "Choose a pickup time in the future.";
      }
    }
    return null;
  }

  async function book() {
    setNotice(null);
    const problem = blocker();
    if (problem) {
      setError(problem);
      return;
    }
    const input = {
      pickup: pickup!,
      dropoff: dropoff!,
      paymentMethod: method,
      vehicleType: VEHICLE,
      ...(scheduling ? { isScheduled: true, scheduledAt: new Date(scheduledAt).toISOString() } : {}),
      ...(forOther
        ? {
            bookedForOther: true,
            passengerName: passenger.name.trim(),
            passengerPhone: passenger.phone.replace(/[\s-]/g, "") || undefined,
            passengerEmail: passenger.email.trim() || undefined,
          }
        : {}),
    };
    const signature = JSON.stringify(input);
    if (attempt.current?.signature !== signature) attempt.current = { signature, key: crypto.randomUUID() };

    setBooking(true);
    setError(null);
    try {
      const result = await ridesApi.book({
        ...input,
        idempotencyKey: attempt.current.key,
        expectedFare: fare,
        callbackUrl: `${window.location.origin}/ride/trip/`,
      });
      void queryClient.invalidateQueries({ queryKey: ["wallet"] });
      void queryClient.invalidateQueries({ queryKey: ["rides"] });
      if (result.authorizationUrl) {
        window.location.assign(result.authorizationUrl);
        return;
      }
      router.replace(links.ride(result.ride.id));
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && err.code === "FARE_CHANGED") {
        setNotice("The fare has changed. Check the new price and book again.");
        attempt.current = null;
        void queryClient.invalidateQueries({ queryKey: quoteKey });
      } else {
        setError(toErrorMessage(err));
      }
      setBooking(false);
    }
  }

  const label = `${scheduling ? "Schedule ride" : "Book ride"}${fare !== undefined ? ` · ${formatNaira(fare)}` : ""}`;
  const action = (
    <Button size="lg" fullWidth onClick={() => void book()} loading={booking}>
      {label}
    </Button>
  );

  return (
    <Container className="py-6 pb-40 sm:py-10 lg:pb-16">
      <div className="flex items-center justify-between gap-3">
        <BackButton fallbackHref={routes.shop} />
        <Link href={routes.rides} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-ink">
          <History className="size-4" aria-hidden />
          My rides
        </Link>
      </div>
      <h1 className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl">Book a ride</h1>
      <p className="mt-1 text-slate-500">A driver picks you up and takes you anywhere in your city.</p>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-8">
        <div className="min-w-0 space-y-6">
          <Section title="Where to?">
            <ol className="space-y-3">
              <PlaceButton
                label="Pickup"
                place={pickup}
                icon={<CircleDot className="size-4" aria-hidden />}
                onClick={() => setPicking("pickup")}
              />
              <PlaceButton
                label="Drop-off"
                place={dropoff}
                icon={<MapPin className="size-4" aria-hidden />}
                onClick={() => setPicking("dropoff")}
              />
            </ol>
          </Section>

          <Section title="Pay with">
            <div className="space-y-3" role="radiogroup" aria-label="Payment method">
              <ChoiceCard
                name="payment"
                checked={method === "WALLET"}
                onChange={() => setChosenMethod("WALLET")}
                icon={<Wallet className="size-5" aria-hidden />}
                title="Asoose wallet"
                description={wallet.isPending ? "Checking balance…" : `Balance ${formatNaira(balance)}`}
                note={fare !== undefined && !walletCovers ? "Not enough to cover this ride" : undefined}
                disabled={fare !== undefined && !walletCovers}
              />
              <ChoiceCard
                name="payment"
                checked={method === "CARD"}
                onChange={() => setChosenMethod("CARD")}
                icon={<CreditCard className="size-5" aria-hidden />}
                title="Pay online now"
                description="Card, transfer or USSD with Paystack"
              />
              <ChoiceCard
                name="payment"
                checked={method === "PAY_ON_ARRIVAL"}
                onChange={() => setChosenMethod("PAY_ON_ARRIVAL")}
                icon={<Banknote className="size-5" aria-hidden />}
                title="Pay on arrival"
                description="Pay the driver, or pay by card from the ride page before the trip ends."
              />
            </div>
          </Section>

          <Section title="Who's riding?">
            <div className="space-y-3" role="radiogroup" aria-label="Who's riding?">
              <ChoiceCard
                name="rider"
                checked={!forOther}
                onChange={() => setForOther(false)}
                icon={<UserRound className="size-5" aria-hidden />}
                title="Me"
                description="The driver will contact you"
              />
              <ChoiceCard
                name="rider"
                checked={forOther}
                onChange={() => setForOther(true)}
                icon={<Users className="size-5" aria-hidden />}
                title="Book for someone else"
                description="The driver will contact them"
              />
            </div>
            {forOther && (
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <TextField
                    label="Passenger name"
                    value={passenger.name}
                    onChange={(e) => setPassenger({ ...passenger, name: e.target.value })}
                    autoComplete="off"
                    maxLength={100}
                  />
                </div>
                <TextField
                  label="Passenger phone"
                  type="tel"
                  inputMode="tel"
                  value={passenger.phone}
                  onChange={(e) => setPassenger({ ...passenger, phone: e.target.value })}
                  placeholder="e.g. 08012345678"
                  autoComplete="off"
                  maxLength={20}
                />
                <TextField
                  label="Passenger email"
                  type="email"
                  value={passenger.email}
                  onChange={(e) => setPassenger({ ...passenger, email: e.target.value })}
                  hint="A phone number or an email is enough"
                  autoComplete="off"
                />
              </div>
            )}
          </Section>

          <Section title="When?">
            <div className="space-y-3" role="radiogroup" aria-label="Pickup time">
              <ChoiceCard
                name="when"
                checked={!scheduling}
                onChange={() => setScheduling(false)}
                icon={<Car className="size-5" aria-hidden />}
                title="Now"
                description="We'll find a driver right away"
              />
              <ChoiceCard
                name="when"
                checked={scheduling}
                onChange={() => {
                  setScheduling(true);
                  if (!scheduledAt) setScheduledAt(toLocalInput(new Date(Date.now() + 60 * 60_000)));
                }}
                icon={<CalendarClock className="size-5" aria-hidden />}
                title="Schedule for later"
                description="Pick a pickup date and time"
              />
            </div>
            {scheduling && (
              <div className="mt-4">
                <TextField
                  label="Pickup date and time"
                  type="datetime-local"
                  value={scheduledAt}
                  min={toLocalInput(new Date())}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  hint="Your local time"
                />
              </div>
            )}
          </Section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="rounded-3xl bg-white p-5 ring-1 ring-slate-200/80 sm:p-6">
            <p className="text-sm font-medium text-slate-500">Fare</p>
            {!routeReady ? (
              <p className="mt-1 text-sm text-slate-500">Set pickup and drop-off to see the fare.</p>
            ) : quote.isError && !quote.isFetching ? (
              <div className="mt-2">
                <p className="text-sm text-red-700">{toErrorMessage(quote.error)}</p>
                <Button variant="secondary" size="sm" className="mt-3" onClick={() => void quote.refetch()}>
                  <RefreshCw className="size-4" aria-hidden />
                  Refresh fare
                </Button>
              </div>
            ) : !quote.data ? (
              <Skeleton className="mt-2 h-9 w-32" />
            ) : (
              <div className={cn("transition-opacity", quote.isFetching && "opacity-50")} aria-busy={quote.isFetching}>
                <p className="mt-1 text-3xl font-bold tracking-tight text-ink">{formatNaira(quote.data.fare)}</p>
                <p className="mt-1 text-sm text-slate-500">
                  {quote.data.distanceKm.toFixed(1)} km · about {Math.max(1, Math.round(quote.data.estimatedDurationMinutes))} min
                </p>
                {quote.data.popularRoute && (
                  <p className="mt-3 text-xs font-medium text-brand-700">Popular route: {quote.data.popularRoute.name}</p>
                )}
                {quote.data.surcharge && quote.data.surcharge.multiplier > 1 && (
                  <p className="mt-2 text-xs font-medium text-amber-700">{surchargeNote(quote.data.surcharge)}</p>
                )}
              </div>
            )}
          </div>
          {notice && <Alert tone="info">{notice}</Alert>}
          {error && <Alert tone="error">{error}</Alert>}
          <div className="hidden lg:block">{action}</div>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 p-4 backdrop-blur lg:hidden">
        {action}
      </div>

      <PlacePickerDialog
        open={picking !== null}
        title={picking === "pickup" ? "Pickup location" : "Drop-off location"}
        initial={picking === "pickup" ? pickup : (dropoff ?? pickup)}
        onClose={() => setPicking(null)}
        onPick={(place) => {
          if (picking === "pickup") setPickup(place);
          else setDropoff(place);
          setPicking(null);
          setError(null);
        }}
      />
    </Container>
  );
}

function PlaceButton({
  label,
  place,
  icon,
  onClick,
}: {
  label: string;
  place: RidePoint | null;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="flex w-full min-w-0 items-center gap-3 rounded-2xl bg-slate-50 p-3.5 text-left ring-1 ring-slate-200/70 transition-colors hover:bg-brand-50/60 hover:ring-brand-200"
      >
        <span
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-full",
            place ? "bg-brand-500 text-white" : "bg-white text-slate-400 ring-1 ring-slate-200",
          )}
        >
          {icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</span>
          <span className={cn("block truncate text-sm", place ? "font-medium text-ink" : "text-slate-500")}>
            {place?.address || "Choose on the map"}
          </span>
        </span>
      </button>
    </li>
  );
}
