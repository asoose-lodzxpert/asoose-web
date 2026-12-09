"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CalendarClock,
  Check,
  CircleDot,
  CreditCard,
  Inbox,
  MapPin,
  Package,
  Plus,
  RefreshCw,
  Send,
  ShoppingBag,
  Truck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { walletApi } from "@/lib/api/addresses";
import { toErrorMessage } from "@/lib/api/client";
import type { PaymentMethod } from "@/lib/api/orders";
import { MAX_DROPOFFS, type ParcelPlace, type ParcelQuote, type ParcelSize } from "@/lib/api/parcels";
import { useAuth } from "@/lib/auth/auth-provider";
import { contactsError, scheduleError, useSendParcel } from "@/lib/delivery/use-send-parcel";
import { formatNaira } from "@/lib/format";
import { links, routes } from "@/lib/site";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ChoiceCard, Section } from "@/components/ui/ChoiceCard";
import { Container } from "@/components/ui/Container";
import { Skeleton } from "@/components/ui/Skeleton";
import { TextField } from "@/components/ui/TextField";
import { PlacePickerDialog } from "./PlacePickerDialog";
import { SIZE_OPTIONS, sizeLabel, surchargeNote } from "./parcel-status";

const STEPS = ["Route", "People", "Confirm"] as const;

type PickerTarget = { kind: "pickup" } | { kind: "dropoff"; index: number } | { kind: "new" };

const SIZE_ICON: Record<ParcelSize, typeof Package> = { SMALL: Package, MEDIUM: ShoppingBag, LARGE: Truck };

/** `<input type="datetime-local">` value for a date, in local time. */
function toLocalInput(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Rendered inside <RequireAuth>: quotes need a signed-in customer. */
export function SendParcelView() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const flow = useSendParcel();
  const { state, isBatch, quote } = flow;

  const [step, setStep] = useState(0);
  const [picker, setPicker] = useState<PickerTarget | null>(null);
  const [stepError, setStepError] = useState<string | null>(null);
  const [scheduling, setScheduling] = useState(false);

  const wallet = useQuery({
    queryKey: ["wallet"],
    queryFn: ({ signal }) => walletApi.get(signal),
  });
  const balance = wallet.data?.availableBalance ?? 0;
  const total = quote.data?.totalFare;
  const walletCovers = total !== undefined && balance >= total;
  const method: PaymentMethod = state.paymentMethod ?? (walletCovers ? "WALLET" : "CARD");

  function pickerTitle(target: PickerTarget) {
    if (target.kind === "pickup") return "Pickup location";
    const n = target.kind === "new" ? state.stops.length + 1 : target.index + 1;
    return isBatch || target.kind === "new" ? `Drop-off ${n}` : "Drop-off location";
  }

  function handlePicked(place: ParcelPlace) {
    if (!picker) return;
    if (picker.kind === "pickup") flow.setPickup(place);
    else if (picker.kind === "dropoff") flow.setDropoff(picker.index, place);
    else flow.addStop(place);
    setPicker(null);
    setStepError(null);
  }

  /** Why the customer can't leave the current step, or null. */
  function blockerFor(current: number): string | null {
    if (current === 0) {
      if (!flow.routeReady) {
        return isBatch ? "Set the pickup and every drop-off location." : "Set the pickup and drop-off locations.";
      }
      if (quote.isError && !quote.isFetching) return "Refresh the price before continuing.";
      if (!flow.quoteCurrent) return "Hold on while we get the price.";
      return null;
    }
    if (current === 1) return contactsError(state);
    return (
      scheduleError(state) ??
      (method === "WALLET" && !walletCovers ? "Your wallet balance is too low. Pay by card instead." : null)
    );
  }

  async function next() {
    flow.clearMessages();
    const blocker = blockerFor(step);
    if (blocker) {
      setStepError(blocker);
      return;
    }
    setStepError(null);
    if (step < 2) {
      setStep(step + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const outcome = await flow.send(method, `${window.location.origin}/delivery/`);
    if (!outcome) return;
    void queryClient.invalidateQueries({ queryKey: ["wallet"] });
    void queryClient.invalidateQueries({ queryKey: ["parcels"] });
    if (outcome.authorizationUrl) {
      window.location.assign(outcome.authorizationUrl);
      return;
    }
    router.replace(outcome.kind === "single" ? links.delivery(outcome.id) : links.deliveryBatch(outcome.batchId));
  }

  function back() {
    setStepError(null);
    flow.clearMessages();
    setStep((s) => Math.max(0, s - 1));
  }

  const message = stepError ?? flow.error;
  const actionLabel =
    step < 2 ? "Continue" : `${state.scheduledAt ? "Schedule" : "Send"}${total !== undefined ? ` · ${formatNaira(total)}` : ""}`;

  const actions = (
    <div className="flex gap-3">
      {step > 0 && (
        <Button variant="secondary" size="lg" onClick={back} disabled={flow.sending} className="px-4">
          <ArrowLeft className="size-4" aria-hidden />
          <span className="sr-only sm:not-sr-only">Back</span>
        </Button>
      )}
      <Button size="lg" fullWidth onClick={() => void next()} loading={flow.sending}>
        {actionLabel}
      </Button>
    </div>
  );

  return (
    <Container className="py-6 pb-40 sm:py-10 lg:pb-16">
      <Link
        href={routes.deliveries}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-ink"
      >
        <Inbox className="size-4" aria-hidden />
        My deliveries
      </Link>
      <h1 className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl">Send a package</h1>
      <p className="mt-1 text-slate-500">A rider picks it up and drops it off, anywhere in your city.</p>

      <StepIndicator step={step} />

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-8">
        <div className="min-w-0 space-y-6">
          {step === 0 && (
            <>
              <Section title={isBatch ? "Route" : "Where is it going?"}>
                <ol className="relative space-y-3">
                  <PlaceButton
                    label={isBatch ? "Pickup · shared by all drop-offs" : "Pickup"}
                    place={state.pickup}
                    icon={<CircleDot className="size-4" aria-hidden />}
                    onClick={() => setPicker({ kind: "pickup" })}
                  />
                  {state.stops.map((stop, index) => (
                    <PlaceButton
                      key={stop.key}
                      label={isBatch ? `Drop-off ${index + 1}` : "Drop-off"}
                      place={stop.dropoff}
                      icon={<MapPin className="size-4" aria-hidden />}
                      onClick={() => setPicker({ kind: "dropoff", index })}
                      onRemove={isBatch ? () => flow.removeStop(index) : undefined}
                    />
                  ))}
                </ol>
                {state.stops.length < MAX_DROPOFFS ? (
                  <button
                    type="button"
                    onClick={() => setPicker({ kind: "new" })}
                    disabled={!flow.canAddStop}
                    className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-200 p-3 text-sm font-semibold text-brand-600 transition-colors hover:border-brand-300 hover:bg-brand-50/50 disabled:cursor-not-allowed disabled:text-slate-400 disabled:hover:border-slate-200 disabled:hover:bg-transparent"
                  >
                    <Plus className="size-4" aria-hidden />
                    Add another drop-off
                  </button>
                ) : (
                  <p className="mt-3 text-center text-sm text-slate-500">
                    You can send up to {MAX_DROPOFFS} packages at once.
                  </p>
                )}
              </Section>

              <Section title={isBatch ? "Package sizes" : "Package size"}>
                <div className="space-y-5">
                  {state.stops.map((stop, index) => (
                    <fieldset key={stop.key}>
                      {isBatch && (
                        <legend className="mb-2 text-sm font-medium text-slate-700">
                          Drop-off {index + 1}
                          {stop.dropoff && (
                            <span className="font-normal text-slate-500"> · {stop.dropoff.address}</span>
                          )}
                        </legend>
                      )}
                      {!isBatch && <legend className="sr-only">Package size</legend>}
                      <div className="grid grid-cols-3 gap-2">
                        {SIZE_OPTIONS.map((option) => {
                          const Icon = SIZE_ICON[option.value];
                          const checked = stop.size === option.value;
                          return (
                            <label
                              key={option.value}
                              className={cn(
                                "flex cursor-pointer flex-col items-center gap-1 rounded-2xl p-3 text-center ring-1 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand-500",
                                checked ? "bg-brand-50/60 ring-2 ring-brand-500" : "ring-slate-200 hover:bg-slate-50",
                              )}
                            >
                              <input
                                type="radio"
                                name={`size-${stop.key}`}
                                checked={checked}
                                onChange={() => flow.setSize(index, option.value)}
                                className="sr-only"
                              />
                              <Icon className={cn("size-6", checked ? "text-brand-600" : "text-slate-500")} aria-hidden />
                              <span className="text-sm font-semibold text-ink">{option.label}</span>
                              <span className="text-xs leading-tight text-slate-500">{option.description}</span>
                            </label>
                          );
                        })}
                      </div>
                    </fieldset>
                  ))}
                </div>
              </Section>
            </>
          )}

          {step === 1 && (
            <>
              <Section title="How can we help?">
                <p className="-mt-2 mb-4 text-sm text-slate-500">
                  {isBatch
                    ? `Choose who you're booking these ${state.stops.length} deliveries for.`
                    : "Choose who you're booking this delivery for."}
                </p>
                <div className="space-y-3" role="radiogroup" aria-label="Who is this delivery for?">
                  <ChoiceCard
                    name="party"
                    checked={state.party === "SENDER"}
                    onChange={() => flow.setParty("SENDER")}
                    icon={<Send className="size-5" aria-hidden />}
                    title="Send a package"
                    description="From you to someone else"
                  />
                  <ChoiceCard
                    name="party"
                    checked={state.party === "RECIPIENT"}
                    onChange={() => flow.setParty("RECIPIENT")}
                    icon={<Inbox className="size-5" aria-hidden />}
                    title="Bring a package to me"
                    description="Pick up from someone and deliver to you"
                    note={isBatch ? "Only for a single drop-off" : undefined}
                    disabled={isBatch}
                  />
                  <ChoiceCard
                    name="party"
                    checked={state.party === "THIRD_PARTY"}
                    onChange={() => flow.setParty("THIRD_PARTY")}
                    icon={<Users className="size-5" aria-hidden />}
                    title="Book for someone else"
                    description="Arrange pickup and delivery for others"
                  />
                </div>
              </Section>

              {state.party !== "SENDER" && (
                <Section title={isBatch ? "Who is sending the packages?" : "Who is sending the package?"}>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <TextField
                      label="Sender's name"
                      value={state.senderName}
                      onChange={(e) => flow.setSender("senderName", e.target.value)}
                      autoComplete="off"
                      maxLength={100}
                    />
                    <TextField
                      label="Sender's phone"
                      type="tel"
                      inputMode="tel"
                      value={state.senderPhone}
                      onChange={(e) => flow.setSender("senderPhone", e.target.value)}
                      placeholder="e.g. 08012345678"
                      autoComplete="off"
                      maxLength={20}
                    />
                  </div>
                </Section>
              )}

              {state.stops.map((stop, index) => (
                <Section
                  key={stop.key}
                  title={
                    state.party === "RECIPIENT"
                      ? "What's in it?"
                      : isBatch
                        ? `Drop-off ${index + 1}: who's receiving it?`
                        : "Who is receiving the package?"
                  }
                >
                  {isBatch && stop.dropoff && (
                    <p className="-mt-2 mb-4 line-clamp-1 text-sm text-slate-500">{stop.dropoff.address}</p>
                  )}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {state.party !== "RECIPIENT" && (
                      <>
                        <TextField
                          label="Recipient's name"
                          value={stop.recipientName}
                          onChange={(e) => flow.setStopField(index, "recipientName", e.target.value)}
                          autoComplete="off"
                          maxLength={100}
                        />
                        <TextField
                          label="Recipient's phone"
                          type="tel"
                          inputMode="tel"
                          value={stop.recipientPhone}
                          onChange={(e) => flow.setStopField(index, "recipientPhone", e.target.value)}
                          placeholder="e.g. 08012345678"
                          autoComplete="off"
                          maxLength={20}
                        />
                      </>
                    )}
                    <div className="sm:col-span-2">
                      <TextField
                        label="What's in it? (optional)"
                        value={stop.description}
                        onChange={(e) => flow.setStopField(index, "description", e.target.value)}
                        placeholder="e.g. Laptop and charger"
                        maxLength={500}
                      />
                    </div>
                  </div>
                </Section>
              ))}

              <p className="px-1 text-sm text-slate-500">
                {state.party === "SENDER"
                  ? `Your profile${user ? ` (${user.firstName}, ${user.phone})` : ""} is the pickup contact.`
                  : state.party === "RECIPIENT"
                    ? `Your profile${user ? ` (${user.firstName}, ${user.phone})` : ""} is the delivery contact.`
                    : "The rider will call the contacts above."}
              </p>
            </>
          )}

          {step === 2 && (
            <>
              <Section title="Summary">
                <ol className="space-y-4">
                  <SummaryStop
                    icon={<CircleDot className="size-4" aria-hidden />}
                    title="Pickup"
                    address={state.pickup?.address}
                    detail={state.party !== "SENDER" ? `${state.senderName.trim()} · ${state.senderPhone.trim()}` : "You"}
                  />
                  {state.stops.map((stop, index) => (
                    <SummaryStop
                      key={stop.key}
                      icon={<MapPin className="size-4" aria-hidden />}
                      title={isBatch ? `Drop-off ${index + 1}` : "Drop-off"}
                      address={stop.dropoff?.address}
                      detail={[
                        state.party === "RECIPIENT"
                          ? "You"
                          : `${stop.recipientName.trim()} · ${stop.recipientPhone.trim()}`,
                        sizeLabel(stop.size),
                        stop.description.trim(),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                      fare={isBatch ? quote.data?.items[index]?.fare : undefined}
                    />
                  ))}
                </ol>
              </Section>

              <Section title="When?">
                <div className="space-y-3" role="radiogroup" aria-label="Pickup time">
                  <ChoiceCard
                    name="when"
                    checked={!scheduling}
                    onChange={() => {
                      setScheduling(false);
                      flow.setSchedule("");
                    }}
                    icon={<Truck className="size-5" aria-hidden />}
                    title="As soon as possible"
                    description="We'll find a rider right away"
                  />
                  <ChoiceCard
                    name="when"
                    checked={scheduling}
                    onChange={() => {
                      setScheduling(true);
                      if (!state.scheduledAt) flow.setSchedule(toLocalInput(new Date(Date.now() + 60 * 60_000)));
                    }}
                    icon={<CalendarClock className="size-5" aria-hidden />}
                    title="Schedule for later"
                    description={isBatch ? "Applies to all drop-offs" : "Pick a pickup date and time"}
                  />
                </div>
                {scheduling && (
                  <div className="mt-4">
                    <TextField
                      label="Pickup date and time"
                      type="datetime-local"
                      value={state.scheduledAt}
                      min={toLocalInput(new Date())}
                      onChange={(e) => flow.setSchedule(e.target.value)}
                      hint="Your local time"
                      error={state.scheduledAt ? (scheduleError(state) ?? undefined) : undefined}
                    />
                  </div>
                )}
              </Section>

              <Section title="Pay with">
                <div className="space-y-3" role="radiogroup" aria-label="Payment method">
                  <ChoiceCard
                    name="payment"
                    checked={method === "WALLET"}
                    onChange={() => flow.setPaymentMethod("WALLET")}
                    icon={<Wallet className="size-5" aria-hidden />}
                    title="Asoose wallet"
                    description={wallet.isPending ? "Checking balance…" : `Balance ${formatNaira(balance)}`}
                    note={total !== undefined && !walletCovers ? "Not enough to cover this delivery" : undefined}
                    disabled={total !== undefined && !walletCovers}
                  />
                  <ChoiceCard
                    name="payment"
                    checked={method === "CARD"}
                    onChange={() => flow.setPaymentMethod("CARD")}
                    icon={<CreditCard className="size-5" aria-hidden />}
                    title="Card, transfer or USSD"
                    description="Pay securely with Paystack"
                  />
                </div>
              </Section>
            </>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <FareCard
            quote={quote.data}
            ready={flow.routeReady}
            loading={quote.isFetching}
            error={quote.isError ? toErrorMessage(quote.error) : null}
            onRetry={() => void quote.refetch()}
            stops={state.stops.length}
          />
          {flow.notice && <Alert tone="info">{flow.notice}</Alert>}
          {message && <Alert tone="error">{message}</Alert>}
          <div className="hidden lg:block">{actions}</div>
        </aside>
      </div>

      {/* Mobile: the action stays in reach. */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 p-4 backdrop-blur lg:hidden">
        {actions}
      </div>

      <PlacePickerDialog
        open={picker !== null}
        title={picker ? pickerTitle(picker) : ""}
        initial={
          picker?.kind === "pickup"
            ? state.pickup
            : picker?.kind === "dropoff"
              ? state.stops[picker.index]?.dropoff ?? null
              : (state.stops[state.stops.length - 1]?.dropoff ?? state.pickup)
        }
        onClose={() => setPicker(null)}
        onPick={handlePicked}
      />
    </Container>
  );
}

function StepIndicator({ step }: { step: number }) {
  return (
    <ol className="mt-6 flex items-center gap-2" aria-label="Progress">
      {STEPS.map((label, index) => {
        const done = index < step;
        const current = index === step;
        return (
          <li key={label} className="flex flex-1 items-center gap-2" aria-current={current ? "step" : undefined}>
            <span
              className={cn(
                "grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold",
                done && "bg-brand-500 text-white",
                current && "bg-ink text-white",
                !done && !current && "bg-white text-slate-400 ring-1 ring-slate-200",
              )}
            >
              {done ? <Check className="size-4" aria-hidden /> : index + 1}
            </span>
            <span className={cn("text-sm font-medium", current ? "text-ink" : "text-slate-500")}>{label}</span>
            {index < STEPS.length - 1 && (
              <span className={cn("h-px flex-1", done ? "bg-brand-400" : "bg-slate-200")} aria-hidden />
            )}
          </li>
        );
      })}
    </ol>
  );
}

function PlaceButton({
  label,
  place,
  icon,
  onClick,
  onRemove,
}: {
  label: string;
  place: ParcelPlace | null;
  icon: React.ReactNode;
  onClick: () => void;
  onRemove?: () => void;
}) {
  return (
    <li className="flex items-center gap-2">
      <button
        type="button"
        onClick={onClick}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl bg-slate-50 p-3.5 text-left ring-1 ring-slate-200/70 transition-colors hover:bg-brand-50/60 hover:ring-brand-200"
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
            {place?.address ?? "Choose on the map"}
          </span>
        </span>
      </button>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${label.toLowerCase()}`}
          className="grid size-9 shrink-0 place-items-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-ink"
        >
          <X className="size-4" aria-hidden />
        </button>
      )}
    </li>
  );
}

function SummaryStop({
  icon,
  title,
  address,
  detail,
  fare,
}: {
  icon: React.ReactNode;
  title: string;
  address?: string;
  detail: string;
  fare?: number;
}) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</p>
          {fare !== undefined && <p className="text-sm font-medium text-ink">{formatNaira(fare)}</p>}
        </div>
        <p className="mt-0.5 text-sm font-medium text-ink">{address}</p>
        <p className="text-sm text-slate-500">{detail}</p>
      </div>
    </li>
  );
}

function FareCard({
  quote,
  ready,
  loading,
  error,
  onRetry,
  stops,
}: {
  quote: ParcelQuote | undefined;
  ready: boolean;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  stops: number;
}) {
  const single = quote?.items.length === 1 ? quote.items[0] : null;
  const surcharge = quote?.items.find((item) => item.surcharge)?.surcharge ?? null;

  return (
    <div className="rounded-3xl bg-white p-5 ring-1 ring-slate-200/80 sm:p-6">
      <p className="text-sm font-medium text-slate-500">
        {stops > 1 ? `Total · ${stops} packages` : "Delivery fee"}
      </p>
      {!ready ? (
        <p className="mt-1 text-sm text-slate-500">Choose the pickup and drop-off to see the price.</p>
      ) : error && !loading ? (
        <div className="mt-2">
          <p className="text-sm text-red-700">{error}</p>
          <Button variant="secondary" size="sm" className="mt-3" onClick={onRetry}>
            <RefreshCw className="size-4" aria-hidden />
            Refresh price
          </Button>
        </div>
      ) : !quote ? (
        <Skeleton className="mt-2 h-9 w-32" />
      ) : (
        <div className={cn("transition-opacity", loading && "opacity-50")} aria-busy={loading}>
          <p className="mt-1 text-3xl font-bold tracking-tight text-ink">{formatNaira(quote.totalFare)}</p>
          {single && (
            <p className="mt-1 text-sm text-slate-500">
              {single.distanceKm.toFixed(1)} km · about {Math.max(1, Math.round(single.estimatedDurationMinutes))} min
            </p>
          )}
          {quote.items.length > 1 && (
            <p className="mt-1 text-sm text-slate-500">Each package gets its own rider and tracking link.</p>
          )}
          {surcharge && <p className="mt-3 text-xs font-medium text-amber-700">{surchargeNote(surcharge)}</p>}
        </div>
      )}
    </div>
  );
}
