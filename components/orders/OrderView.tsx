"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, CircleX, CreditCard } from "lucide-react";
import { ApiError } from "@/lib/api/client";
import { FINAL_ORDER_STATUSES, ordersApi, type Order } from "@/lib/api/orders";
import { formatDateTime, formatNaira } from "@/lib/format";
import { links, routes } from "@/lib/site";
import { cn } from "@/lib/utils";
import { BackButton } from "@/components/ui/BackButton";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { PageSpinner } from "@/components/ui/Spinner";
import { NotFoundState } from "@/components/shop/NotFoundState";
import { StoreButtons } from "@/components/shared/StoreButtons";
import { ORDER_STEPS, statusLabel, statusTone, stepIndex } from "./order-status";

const POLL_MS = 15_000;

/**
 * Order confirmation and live status. Paystack sends card payers back here
 * with `?reference=`; we verify it, then switch to the `?id=` URL.
 */
export function OrderView() {
  const searchParams = useSearchParams();
  const reference = searchParams.get("reference") ?? searchParams.get("trxref");
  const orderId = searchParams.get("id");

  if (reference && !orderId) return <VerifyPayment reference={reference} />;
  if (!orderId) {
    return <NotFoundState title="Order not found" description="Find all your orders under My orders." />;
  }
  return <OrderDetails orderId={orderId} />;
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
    void queryClient.invalidateQueries({ queryKey: ["cart"] });
    router.replace(data.orderId ? links.order(data.orderId) : routes.orders);
  }, [data, router, queryClient]);

  if (isError) {
    return (
      <NotFoundState
        title="We couldn't confirm your payment"
        description="If you were charged, your order will update shortly. Check My orders for its status."
      />
    );
  }
  return <PageSpinner label="Confirming your payment" />;
}

function OrderDetails({ orderId }: { orderId: string }) {
  const { data: order, error, isPending } = useQuery({
    queryKey: ["order", orderId],
    queryFn: ({ signal }) => ordersApi.get(orderId, signal),
    refetchInterval: (query) =>
      query.state.data && FINAL_ORDER_STATUSES.has(query.state.data.status) ? false : POLL_MS,
  });

  if (error instanceof ApiError && [400, 403, 404].includes(error.status)) {
    return <NotFoundState title="Order not found" description="Find all your orders under My orders." />;
  }
  if (isPending || !order) return <PageSpinner />;

  const vendorName = order.restaurantName ?? order.storeName ?? "Your order";
  const step = stepIndex(order.status);
  const awaitingPayment =
    order.paymentMethod === "CARD" && order.paymentStatus === "PENDING" && step !== -1;

  return (
    <Container className="max-w-2xl py-8 sm:py-12">
      <title>{`Order ${order.orderNumber} · Asoose`}</title>
      <BackButton fallbackHref={routes.orders} label="My orders" className="mb-6" />

      <div className="animate-in text-center">
        <span
          className={cn(
            "mx-auto grid size-16 place-items-center rounded-full",
            step === -1 ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-600",
          )}
        >
          {step === -1 ? <CircleX className="size-8" aria-hidden /> : <Check className="size-8" aria-hidden />}
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          {step === -1
            ? `Order ${statusLabel(order.status).toLowerCase()}`
            : awaitingPayment
              ? "Almost there"
              : step === 4
                ? "Enjoy your order!"
                : "Order placed!"}
        </h1>
        <p className="mt-2 text-slate-500">
          {vendorName} · Order #{order.orderNumber}
        </p>
      </div>

      {awaitingPayment && (
        <div className="mt-8 rounded-3xl bg-amber-50 p-5 ring-1 ring-amber-200">
          <p className="font-semibold text-amber-900">Payment not completed</p>
          <p className="mt-1 text-sm text-amber-800">
            The store starts on your order once payment goes through.
          </p>
          {order.authorizationUrl && (
            <a
              href={order.authorizationUrl}
              className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white hover:bg-black"
            >
              <CreditCard className="size-4" aria-hidden />
              Complete payment · {formatNaira(order.total)}
            </a>
          )}
        </div>
      )}

      {step !== -1 && <Timeline current={step} />}

      <OrderSummaryCard order={order} />

      <div className="mt-8 rounded-3xl bg-ink p-6 text-center text-white">
        <p className="font-semibold">Track your rider live in the Asoose app</p>
        <p className="mt-1 text-sm text-white/70">Get updates the moment your order moves.</p>
        <div className="mt-4 flex justify-center">
          <StoreButtons variant="light" />
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <ButtonLink href={routes.orders} variant="secondary">
          My orders
        </ButtonLink>
        <ButtonLink href={routes.shop}>Keep shopping</ButtonLink>
      </div>
    </Container>
  );
}

function Timeline({ current }: { current: number }) {
  return (
    <ol className="mt-10 rounded-3xl bg-white p-6 ring-1 ring-slate-200/80" aria-label="Order progress">
      {ORDER_STEPS.map((item, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li key={item.key} className="relative flex gap-4 pb-6 last:pb-0">
            {index < ORDER_STEPS.length - 1 && (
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
              {item.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function OrderSummaryCard({ order }: { order: Order }) {
  return (
    <section className="mt-6 rounded-3xl bg-white p-6 ring-1 ring-slate-200/80">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-bold text-ink">Order summary</h2>
        <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", statusTone(order.status))}>
          {statusLabel(order.status)}
        </span>
      </div>
      <p className="mt-1 text-sm text-slate-500">{formatDateTime(order.createdAt)}</p>

      <ul className="mt-5 space-y-3">
        {order.items.map((item) => (
          <li key={item.id} className="flex items-center gap-3 text-sm">
            <RemoteImage src={item.image} alt="" className="size-11 shrink-0 rounded-lg" />
            <span className="min-w-0 flex-1">
              <span className="line-clamp-1 font-medium text-ink">{item.name}</span>
              <span className="text-slate-500">× {item.quantity}</span>
            </span>
            <span className="font-medium text-ink">{formatNaira(item.price * item.quantity)}</span>
          </li>
        ))}
      </ul>

      <dl className="mt-5 space-y-2 border-t border-slate-100 pt-5 text-sm text-slate-600">
        <Row label="Subtotal" value={formatNaira(order.subtotal)} />
        <Row label="Delivery" value={formatNaira(order.deliveryFee)} />
        {order.serviceFee > 0 && <Row label="Service fee" value={formatNaira(order.serviceFee)} />}
        {order.vat > 0 && <Row label="VAT" value={formatNaira(order.vat)} />}
        {order.discount > 0 && <Row label="Discount" value={`−${formatNaira(order.discount)}`} />}
        <div className="flex justify-between border-t border-slate-100 pt-3 text-base font-bold text-ink">
          <dt>Total</dt>
          <dd>{formatNaira(order.total)}</dd>
        </div>
        <Row label="Paid with" value={order.paymentMethod === "WALLET" ? "Asoose wallet" : "Card"} />
      </dl>
      {order.deliveryNote && (
        <p className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">Note: {order.deliveryNote}</p>
      )}
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

