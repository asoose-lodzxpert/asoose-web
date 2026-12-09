"use client";

import { useCallback, useReducer, useRef, useState } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, toErrorMessage } from "@/lib/api/client";
import type { PaymentMethod } from "@/lib/api/orders";
import {
  MAX_DROPOFFS,
  parcelsApi,
  type ParcelItemInput,
  type ParcelParty,
  type ParcelPlace,
  type ParcelQuote,
  type ParcelSize,
} from "@/lib/api/parcels";

/**
 * State for the "Send a package" flow, ported from the app's ParcelSendCubit.
 * One drop-off goes through the v1 endpoints; two or more through v2 as a
 * single batch with one payment.
 */

export interface Stop {
  /** Stable React key. */
  key: string;
  dropoff: ParcelPlace | null;
  size: ParcelSize;
  recipientName: string;
  recipientPhone: string;
  description: string;
}

export interface SendParcelState {
  pickup: ParcelPlace | null;
  stops: Stop[];
  party: ParcelParty;
  senderName: string;
  senderPhone: string;
  /** `<input type="datetime-local">` value; empty means "as soon as possible". */
  scheduledAt: string;
  paymentMethod: PaymentMethod | null;
}

export type StopField = "recipientName" | "recipientPhone" | "description";

type Action =
  | { type: "pickup"; place: ParcelPlace }
  | { type: "dropoff"; index: number; place: ParcelPlace }
  | { type: "addStop"; place: ParcelPlace }
  | { type: "removeStop"; index: number }
  | { type: "size"; index: number; size: ParcelSize }
  | { type: "stopField"; index: number; field: StopField; value: string }
  | { type: "party"; party: ParcelParty }
  | { type: "sender"; field: "senderName" | "senderPhone"; value: string }
  | { type: "schedule"; value: string }
  | { type: "payment"; method: PaymentMethod };

let stopSeq = 0;
const newStop = (dropoff: ParcelPlace | null = null, size: ParcelSize = "SMALL"): Stop => ({
  key: `stop-${++stopSeq}`,
  dropoff,
  size,
  recipientName: "",
  recipientPhone: "",
  description: "",
});

const initialState = (): SendParcelState => ({
  pickup: null,
  stops: [newStop()],
  party: "SENDER",
  senderName: "",
  senderPhone: "",
  scheduledAt: "",
  paymentMethod: null,
});

const updateStop = (state: SendParcelState, index: number, patch: Partial<Stop>): SendParcelState =>
  index < 0 || index >= state.stops.length
    ? state
    : { ...state, stops: state.stops.map((stop, i) => (i === index ? { ...stop, ...patch } : stop)) };

export const canAddStop = (state: SendParcelState) =>
  state.stops.length < MAX_DROPOFFS && state.stops[state.stops.length - 1].dropoff !== null;

function reducer(state: SendParcelState, action: Action): SendParcelState {
  switch (action.type) {
    case "pickup":
      return { ...state, pickup: action.place };
    case "dropoff":
      return updateStop(state, action.index, { dropoff: action.place });
    case "addStop":
      if (!canAddStop(state)) return state;
      return {
        ...state,
        stops: [...state.stops, newStop(action.place, state.stops[state.stops.length - 1].size)],
        // "Bring a package to me" doesn't fit several drop-offs.
        party: state.party === "RECIPIENT" ? "SENDER" : state.party,
      };
    case "removeStop":
      if (state.stops.length <= 1) return state;
      return { ...state, stops: state.stops.filter((_, i) => i !== action.index) };
    case "size":
      return updateStop(state, action.index, { size: action.size });
    case "stopField":
      return updateStop(state, action.index, { [action.field]: action.value });
    case "party":
      if (action.party === "RECIPIENT" && state.stops.length > 1) return state;
      return { ...state, party: action.party };
    case "sender":
      return { ...state, [action.field]: action.value };
    case "schedule":
      return { ...state, scheduledAt: action.value };
    case "payment":
      return { ...state, paymentMethod: action.method };
  }
}

const PHONE = /^\+?\d{7,15}$/;
export const isValidPhone = (value: string) => PHONE.test(value.replace(/[\s-]/g, ""));
const cleanPhone = (value: string) => value.replace(/[\s-]/g, "");

/** Same checks as the app's contact step; null when everything is filled in. */
export function contactsError(state: SendParcelState): string | null {
  const batch = state.stops.length > 1;
  if (state.party !== "SENDER") {
    if (state.senderName.trim().length < 2) return "Enter the sender's name.";
    if (!isValidPhone(state.senderPhone)) return "Enter a valid sender phone number.";
  }
  for (const [i, stop] of state.stops.entries()) {
    const where = batch ? ` for drop-off ${i + 1}` : "";
    if (state.party !== "RECIPIENT") {
      if (stop.recipientName.trim().length < 2) return `Enter the recipient's name${where}.`;
      if (!isValidPhone(stop.recipientPhone)) return `Enter a valid recipient phone number${where}.`;
    }
    const description = stop.description.trim();
    if (description.length > 0 && description.length < 3) return `The description${where} is too short.`;
  }
  return null;
}

/** Null when the pickup time is fine (unset or in the future). */
export function scheduleError(state: SendParcelState): string | null {
  if (!state.scheduledAt) return null;
  const at = new Date(state.scheduledAt);
  if (Number.isNaN(at.getTime()) || at.getTime() <= Date.now()) {
    return "Choose a pickup time in the future.";
  }
  return null;
}

function buildItems(state: SendParcelState): ParcelItemInput[] {
  const pickup = state.pickup!;
  const scheduledAt = state.scheduledAt ? new Date(state.scheduledAt).toISOString() : undefined;
  const withSender = state.party !== "SENDER";
  const withRecipient = state.party !== "RECIPIENT";
  return state.stops.map((stop) => ({
    pickup,
    dropoff: stop.dropoff!,
    size: stop.size,
    party: state.party,
    description: stop.description.trim() || undefined,
    scheduledAt,
    ...(withRecipient
      ? { recipientName: stop.recipientName.trim(), recipientPhone: cleanPhone(stop.recipientPhone) }
      : {}),
    ...(withSender
      ? { senderName: state.senderName.trim(), senderPhone: cleanPhone(state.senderPhone) }
      : {}),
  }));
}

export type SendOutcome =
  | { kind: "single"; id: string; authorizationUrl?: string }
  | { kind: "batch"; batchId: string; authorizationUrl?: string };

export function useSendParcel() {
  const queryClient = useQueryClient();
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // Reused across retries of the same send, so a request that reached the
  // server but timed out on the way back can't create a duplicate.
  const attempt = useRef<{ signature: string; key: string } | null>(null);

  const routeReady = state.pickup !== null && state.stops.every((s) => s.dropoff !== null);
  const route = state.stops.map((s) => ({
    pickup: state.pickup!,
    dropoff: s.dropoff!,
    size: s.size,
  }));
  const isBatch = state.stops.length > 1;

  // The key is the whole route, so a slow quote for an older route can never
  // show up as the fare for the current one.
  const quoteKey = [
    "parcel-quote",
    routeReady
      ? route.map((r) => [r.pickup.latitude, r.pickup.longitude, r.dropoff.latitude, r.dropoff.longitude, r.size])
      : null,
  ];
  const quote = useQuery<ParcelQuote>({
    queryKey: quoteKey,
    queryFn: async ({ signal }) => {
      if (route.length > 1) return parcelsApi.estimateBatch(route, signal);
      const estimate = await parcelsApi.estimate(route[0], signal);
      return { items: [estimate], totalFare: estimate.fare };
    },
    enabled: routeReady,
    placeholderData: keepPreviousData,
    retry: false,
    staleTime: 60_000,
  });
  /** The quote matches what's on screen right now. */
  const quoteCurrent = routeReady && quote.isSuccess && !quote.isPlaceholderData && !quote.isFetching;

  const send = useCallback(
    async (method: PaymentMethod, callbackUrl: string): Promise<SendOutcome | null> => {
      if (!routeReady || !quoteCurrent || !quote.data || sending) return null;
      const problem = contactsError(state) ?? scheduleError(state);
      if (problem) {
        setError(problem);
        return null;
      }
      const items = buildItems(state);
      const signature = JSON.stringify([items, method]);
      if (attempt.current?.signature !== signature) {
        attempt.current = { signature, key: crypto.randomUUID() };
      }
      const payment = { paymentMethod: method, idempotencyKey: attempt.current.key, callbackUrl };

      setSending(true);
      setError(null);
      setNotice(null);
      try {
        if (items.length === 1) {
          const result = await parcelsApi.send(items[0], { ...payment, expectedFare: quote.data.totalFare });
          return { kind: "single", id: result.parcel.id, authorizationUrl: result.authorizationUrl };
        }
        const result = await parcelsApi.sendBatch(items, {
          ...payment,
          expectedTotalFare: quote.data.totalFare,
        });
        return { kind: "batch", batchId: result.batch.id, authorizationUrl: result.authorizationUrl };
      } catch (err) {
        if (err instanceof ApiError && err.status === 409 && err.code === "FARE_CHANGED") {
          // The price went up since the quote; show the new one before sending again.
          setNotice("The price has changed. Check the new total and send again.");
          attempt.current = null;
          void queryClient.invalidateQueries({ queryKey: quoteKey });
        } else {
          setError(toErrorMessage(err));
        }
        return null;
      } finally {
        setSending(false);
      }
    },
    // quoteKey is derived from state, which is already a dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [routeReady, quoteCurrent, quote.data, state, sending, queryClient],
  );

  return {
    state,
    isBatch,
    routeReady,
    canAddStop: canAddStop(state),
    quote,
    quoteCurrent,
    sending,
    error,
    notice,
    clearMessages: () => {
      setError(null);
      setNotice(null);
    },
    setPickup: (place: ParcelPlace) => dispatch({ type: "pickup", place }),
    setDropoff: (index: number, place: ParcelPlace) => dispatch({ type: "dropoff", index, place }),
    addStop: (place: ParcelPlace) => dispatch({ type: "addStop", place }),
    removeStop: (index: number) => dispatch({ type: "removeStop", index }),
    setSize: (index: number, size: ParcelSize) => dispatch({ type: "size", index, size }),
    setStopField: (index: number, field: StopField, value: string) =>
      dispatch({ type: "stopField", index, field, value }),
    setParty: (party: ParcelParty) => dispatch({ type: "party", party }),
    setSender: (field: "senderName" | "senderPhone", value: string) =>
      dispatch({ type: "sender", field, value }),
    setSchedule: (value: string) => dispatch({ type: "schedule", value }),
    setPaymentMethod: (method: PaymentMethod) => dispatch({ type: "payment", method }),
    send,
  };
}
