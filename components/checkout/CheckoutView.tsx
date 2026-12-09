"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CreditCard, MapPin, Plus, ShoppingBag, Wallet } from "lucide-react";
import { addressesApi, walletApi, type Address } from "@/lib/api/addresses";
import { toErrorMessage } from "@/lib/api/client";
import { ordersApi, type PaymentMethod } from "@/lib/api/orders";
import { useCart } from "@/lib/cart/cart-provider";
import { formatNaira, humanize } from "@/lib/format";
import { links, routes } from "@/lib/site";
import { Alert } from "@/components/ui/Alert";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ChoiceCard, Section } from "@/components/ui/ChoiceCard";
import { Container } from "@/components/ui/Container";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { Skeleton } from "@/components/ui/Skeleton";
import { PageSpinner } from "@/components/ui/Spinner";
import { AddressDialog } from "./AddressDialog";

/** Rendered inside <RequireAuth>, so the cart is the account cart. */
export function CheckoutView() {
  const cart = useCart();
  const router = useRouter();
  const queryClient = useQueryClient();

  const addresses = useQuery({
    queryKey: ["addresses"],
    queryFn: ({ signal }) => addressesApi.list(signal),
  });
  const wallet = useQuery({
    queryKey: ["wallet"],
    queryFn: ({ signal }) => walletApi.get(signal),
  });

  const [chosenAddressId, setChosenAddressId] = useState<string | null>(null);
  const [addingAddress, setAddingAddress] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(null);
  const [note, setNote] = useState("");
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // One idempotency key per distinct order attempt, so a double click or a
  // retry after a network blip can't place the same order twice.
  const attempt = useRef<{ signature: string; key: string } | null>(null);

  const addressList = addresses.data ?? [];
  const addressId =
    chosenAddressId ??
    (addressList.find((a) => a.isDefault && a.serviceAvailable) ??
      addressList.find((a) => a.serviceAvailable) ??
      addressList[0])?.id ??
    null;

  const quote = useQuery({
    // Cart contents are part of the key so the totals follow quantity edits.
    queryKey: ["quote", addressId, cart.itemCount, cart.subtotal],
    queryFn: ({ signal }) => ordersApi.quote(addressId!, signal),
    enabled: Boolean(addressId) && cart.ready && cart.lines.length > 0,
    retry: false,
  });

  const pricing = quote.data?.pricing;
  const balance = wallet.data?.availableBalance ?? 0;
  const walletCovers = pricing ? balance >= pricing.total : false;
  const method: PaymentMethod = paymentMethod ?? (walletCovers ? "WALLET" : "CARD");

  // While placing, the cart empties before we navigate away; don't flash the empty state.
  if (!cart.ready || (placing && cart.lines.length === 0)) return <PageSpinner />;

  if (cart.lines.length === 0) {
    return (
      <Container className="flex flex-col items-center py-24 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-brand-50 text-brand-600">
          <ShoppingBag className="size-7" aria-hidden />
        </span>
        <h1 className="mt-5 text-2xl font-bold text-ink">Your cart is empty</h1>
        <p className="mt-2 text-slate-500">Add something delicious and come back to check out.</p>
        <div className="mt-6 flex gap-3">
          <ButtonLink href={routes.shop}>Start shopping</ButtonLink>
          <ButtonLink href={routes.orders} variant="secondary">
            My orders
          </ButtonLink>
        </div>
      </Container>
    );
  }

  const blocker = !addressId
    ? "Add a delivery address to continue."
    : quote.isError
      ? toErrorMessage(quote.error)
      : pricing && !pricing.meetsMinimumOrder
        ? `Add ${formatNaira(pricing.minimumOrder - pricing.subtotal)} more to reach the ${formatNaira(pricing.minimumOrder)} minimum order.`
        : method === "WALLET" && !walletCovers
          ? "Your wallet balance is too low for this order. Pay by card instead."
          : null;

  async function placeOrder() {
    if (!addressId || !pricing || blocker) return;
    setPlacing(true);
    setError(null);

    const signature = JSON.stringify([addressId, method, note.trim(), cart.lines.map((l) => [l.lineId, l.quantity])]);
    if (attempt.current?.signature !== signature) {
      attempt.current = { signature, key: crypto.randomUUID() };
    }

    try {
      const result = await ordersApi.checkout({
        deliveryAddressId: addressId,
        paymentMethod: method,
        deliveryNote: note.trim() || undefined,
        idempotencyKey: attempt.current.key,
        callbackUrl: `${window.location.origin}/order/`,
      });
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
      void queryClient.invalidateQueries({ queryKey: ["wallet"] });
      if (result.authorizationUrl) {
        window.location.assign(result.authorizationUrl);
        return;
      }
      router.replace(links.order(result.orderId));
    } catch (err) {
      setError(toErrorMessage(err));
      setPlacing(false);
    }
  }

  function handleAddressCreated(address: Address) {
    setAddingAddress(false);
    queryClient.setQueryData<Address[]>(["addresses"], (list = []) => [address, ...list]);
    setChosenAddressId(address.id);
  }

  return (
    <Container className="py-6 pb-40 sm:py-10 lg:pb-16">
      <Link
        href={cart.vendor?.slug ? links.vendor(cart.vendor.slug) : routes.shop}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-ink"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {cart.vendor ? `Back to ${cart.vendor.name}` : "Keep shopping"}
      </Link>
      <h1 className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl">Checkout</h1>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div className="space-y-6">
          {/* Delivery address */}
          <Section title="Deliver to">
            {addresses.isPending ? (
              <Skeleton className="h-20 w-full rounded-2xl" />
            ) : (
              <div className="space-y-3" role="radiogroup" aria-label="Delivery address">
                {addressList.map((address) => (
                  <ChoiceCard
                    key={address.id}
                    name="address"
                    checked={address.id === addressId}
                    onChange={() => setChosenAddressId(address.id)}
                    icon={<MapPin className="size-5" aria-hidden />}
                    title={humanize(address.label)}
                    description={[address.street, address.apartment].filter(Boolean).join(", ")}
                    note={address.serviceAvailable ? undefined : "Outside our delivery area"}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => setAddingAddress(true)}
                  className="flex w-full items-center gap-3 rounded-2xl border-2 border-dashed border-slate-200 p-4 text-left font-semibold text-brand-600 transition-colors hover:border-brand-300 hover:bg-brand-50/50"
                >
                  <Plus className="size-5" aria-hidden />
                  Add a new address
                </button>
              </div>
            )}
          </Section>

          {/* Payment */}
          <Section title="Pay with">
            <div className="space-y-3" role="radiogroup" aria-label="Payment method">
              <ChoiceCard
                name="payment"
                checked={method === "WALLET"}
                onChange={() => setPaymentMethod("WALLET")}
                icon={<Wallet className="size-5" aria-hidden />}
                title="Asoose wallet"
                description={
                  wallet.isPending ? "Checking balance…" : `Balance ${formatNaira(balance)}`
                }
                note={pricing && !walletCovers ? "Not enough to cover this order" : undefined}
                disabled={Boolean(pricing) && !walletCovers}
              />
              <ChoiceCard
                name="payment"
                checked={method === "CARD"}
                onChange={() => setPaymentMethod("CARD")}
                icon={<CreditCard className="size-5" aria-hidden />}
                title="Card, transfer or USSD"
                description="Pay securely with Paystack"
              />
            </div>
          </Section>

          <Section title="Note for the store">
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={500}
              rows={3}
              placeholder="Optional, e.g. no onions, extra pepper"
              className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm placeholder:text-slate-400 focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
            />
          </Section>
        </div>

        {/* Order summary */}
        <aside className="rounded-3xl bg-white p-6 ring-1 ring-slate-200/80 lg:sticky lg:top-24">
          <h2 className="font-bold text-ink">{cart.vendor?.name ?? "Your order"}</h2>
          <ul className="mt-4 space-y-3">
            {cart.lines.map((line) => (
              <li key={line.lineId} className="flex items-center gap-3 text-sm">
                <RemoteImage src={line.image} alt="" className="size-11 shrink-0 rounded-lg" />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-1 font-medium text-ink">{line.name}</span>
                  <span className="text-slate-500">× {line.quantity}</span>
                </span>
                <span className="font-medium text-ink">{formatNaira(line.lineTotal)}</span>
              </li>
            ))}
          </ul>

          <dl className="mt-5 space-y-2 border-t border-slate-100 pt-5 text-sm">
            <PriceRow label="Subtotal" value={pricing?.subtotal ?? cart.subtotal} />
            {quote.isFetching && !pricing ? (
              <Skeleton className="h-16 w-full" />
            ) : (
              pricing && (
                <>
                  <PriceRow label="Delivery" value={pricing.deliveryFee} />
                  {pricing.serviceFee > 0 && <PriceRow label="Service fee" value={pricing.serviceFee} />}
                  {pricing.vat > 0 && <PriceRow label="VAT" value={pricing.vat} />}
                  {pricing.discount > 0 && <PriceRow label="Discount" value={-pricing.discount} />}
                </>
              )
            )}
            <div className="flex justify-between border-t border-slate-100 pt-3 text-base font-bold text-ink">
              <dt>Total</dt>
              <dd>{pricing ? formatNaira(pricing.total) : "—"}</dd>
            </div>
          </dl>

          {(error || blocker) && (
            <Alert tone={error ? "error" : "info"} className="mt-5">
              {error ?? blocker}
            </Alert>
          )}

          <Button
            fullWidth
            size="lg"
            className="mt-5 hidden lg:flex"
            onClick={() => void placeOrder()}
            loading={placing}
            disabled={!pricing || Boolean(blocker)}
          >
            Place order{pricing ? ` · ${formatNaira(pricing.total)}` : ""}
          </Button>
        </aside>
      </div>

      {/* Mobile: the action stays in reach. */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 p-4 backdrop-blur lg:hidden">
        <Button
          fullWidth
          size="lg"
          onClick={() => void placeOrder()}
          loading={placing}
          disabled={!pricing || Boolean(blocker)}
        >
          Place order{pricing ? ` · ${formatNaira(pricing.total)}` : ""}
        </Button>
      </div>

      <AddressDialog
        open={addingAddress}
        onClose={() => setAddingAddress(false)}
        onCreated={handleAddressCreated}
      />
    </Container>
  );
}

function PriceRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between text-slate-600">
      <dt>{label}</dt>
      <dd>{value < 0 ? `−${formatNaira(-value)}` : formatNaira(value)}</dd>
    </div>
  );
}
