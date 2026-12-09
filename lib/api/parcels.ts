import { apiRequest } from "./client";
import type { PaymentMethod } from "./orders";

export type ParcelSize = "SMALL" | "MEDIUM" | "LARGE";
/** The signed-in customer's own role in the delivery. */
export type ParcelParty = "SENDER" | "RECIPIENT" | "THIRD_PARTY";
export type ParcelStatus =
  | "SCHEDULED"
  | "PENDING"
  | "SEARCHING_RIDER"
  | "RIDER_ASSIGNED"
  | "RIDER_ACCEPTED"
  | "PICKED_UP"
  | "IN_TRANSIT"
  | "DELIVERED"
  | "CANCELLED_BY_USER"
  | "CANCELLED_BY_RIDER"
  | "CANCELLED_BY_SYSTEM";

/** A point picked on the map, as the backend's location schema expects it. */
export interface ParcelPlace {
  latitude: number;
  longitude: number;
  address: string;
}

export interface Surcharge {
  multiplier: number;
  reason: "NIGHT" | "RAIN" | null;
}

export interface ParcelEstimate {
  distanceKm: number;
  estimatedDurationMinutes: number;
  fare: number;
  sizeMultiplier: number;
  surcharge: Surcharge | null;
}

/** Fares for every drop-off; a single delivery is a quote with one item. */
export interface ParcelQuote {
  items: ParcelEstimate[];
  totalFare: number;
}

export interface ParcelAddress {
  street: string;
  city: string;
  state: string;
  latitude: number;
  longitude: number;
  address: string | null;
}

export interface ParcelRider {
  name: string;
  vehicleType?: string;
  phone: string | null;
  rating?: number;
}

export interface Parcel {
  id: string;
  trackingId: string;
  batchId: string | null;
  status: ParcelStatus;
  scheduledAt: string | null;
  senderName: string | null;
  senderPhone: string | null;
  size: ParcelSize;
  surchargeMultiplier: number;
  surchargeReason: string | null;
  description: string | null;
  recipientName: string;
  recipientPhone: string;
  pickupAddress: ParcelAddress | null;
  dropoffAddress: ParcelAddress | null;
  fare: number | null;
  distance: number | null;
  duration: number | null;
  paymentMethod: PaymentMethod | "CASH" | null;
  paymentStatus: string | null;
  pickedUpAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  createdAt: string;
  customer: { name: string; phone: string | null } | null;
  rider: ParcelRider | null;
}

/** Row in the deliveries list. */
export type ParcelSummary = Pick<
  Parcel,
  | "id"
  | "trackingId"
  | "status"
  | "scheduledAt"
  | "size"
  | "fare"
  | "paymentMethod"
  | "paymentStatus"
  | "recipientName"
  | "pickupAddress"
  | "dropoffAddress"
  | "createdAt"
>;

export interface ParcelBatch {
  id: string;
  paymentMethod: PaymentMethod;
  paymentStatus: string;
  totalFare: number;
  parcelCount: number;
  createdAt: string;
}

export interface ParcelBatchResult {
  batch: ParcelBatch;
  parcels: Parcel[];
  authorizationUrl?: string;
}

export interface SendParcelResult {
  parcel: Parcel;
  authorizationUrl?: string;
}

/** Public view for anyone holding the tracking ID, e.g. the recipient. */
export interface ParcelTracking {
  trackingId: string;
  status: ParcelStatus;
  scheduledAt: string | null;
  size: ParcelSize;
  pickupAddress: ParcelAddress | null;
  dropoffAddress: ParcelAddress | null;
  rider: ParcelRider | null;
  pickedUpAt: string | null;
  deliveredAt: string | null;
}

/** One delivery's details, shared by single and multi-drop-off sends. */
export interface ParcelItemInput {
  pickup: ParcelPlace;
  dropoff: ParcelPlace;
  size: ParcelSize;
  party: ParcelParty;
  description?: string;
  scheduledAt?: string;
  recipientName?: string;
  recipientPhone?: string;
  senderName?: string;
  senderPhone?: string;
}

interface PaymentFields {
  paymentMethod: PaymentMethod;
  idempotencyKey: string;
  /** Where Paystack returns the customer after a card payment. */
  callbackUrl?: string;
}

/** Up to this many drop-offs can be paid for together. */
export const MAX_DROPOFFS = 10;

/** Statuses after which a delivery no longer changes. */
export const FINAL_PARCEL_STATUSES = new Set<ParcelStatus>([
  "DELIVERED",
  "CANCELLED_BY_USER",
  "CANCELLED_BY_RIDER",
  "CANCELLED_BY_SYSTEM",
]);

/** Customers can cancel until a rider has accepted the job. */
export const CANCELLABLE_PARCEL_STATUSES = new Set<ParcelStatus>([
  "PENDING",
  "SCHEDULED",
  "SEARCHING_RIDER",
  "RIDER_ASSIGNED",
]);

const toPoint = ({ latitude, longitude, address }: ParcelPlace) => ({ latitude, longitude, address });

export const parcelsApi = {
  estimate: (
    item: { pickup: ParcelPlace; dropoff: ParcelPlace; size: ParcelSize },
    signal?: AbortSignal,
  ) =>
    apiRequest<ParcelEstimate>("/parcels/estimate", {
      method: "POST",
      auth: true,
      body: { pickup: toPoint(item.pickup), dropoff: toPoint(item.dropoff), size: item.size },
      signal,
    }),

  estimateBatch: (
    items: { pickup: ParcelPlace; dropoff: ParcelPlace; size: ParcelSize }[],
    signal?: AbortSignal,
  ) =>
    apiRequest<ParcelQuote>("/parcels/estimate", {
      method: "POST",
      auth: true,
      version: "v2",
      body: {
        items: items.map((i) => ({ pickup: toPoint(i.pickup), dropoff: toPoint(i.dropoff), size: i.size })),
      },
      signal,
    }),

  send: (item: ParcelItemInput, payment: PaymentFields & { expectedFare?: number }) =>
    apiRequest<SendParcelResult>("/parcels", {
      method: "POST",
      auth: true,
      body: { ...item, pickup: toPoint(item.pickup), dropoff: toPoint(item.dropoff), ...payment },
    }),

  sendBatch: (items: ParcelItemInput[], payment: PaymentFields & { expectedTotalFare?: number }) =>
    apiRequest<ParcelBatchResult>("/parcels", {
      method: "POST",
      auth: true,
      version: "v2",
      body: {
        items: items.map((i) => ({ ...i, pickup: toPoint(i.pickup), dropoff: toPoint(i.dropoff) })),
        ...payment,
      },
    }),

  list: (page = 1, signal?: AbortSignal) =>
    apiRequest<{ parcels: ParcelSummary[]; pagination: { page: number; totalPages: number } }>(
      "/parcels",
      { auth: true, query: { page, limit: 20 }, signal },
    ),

  get: (id: string, signal?: AbortSignal) =>
    apiRequest<Parcel>(`/parcels/${encodeURIComponent(id)}`, { auth: true, signal }),

  getBatch: (batchId: string, signal?: AbortSignal) =>
    apiRequest<ParcelBatchResult>(`/parcels/batches/${encodeURIComponent(batchId)}`, {
      auth: true,
      version: "v2",
      signal,
    }),

  /** Code the customer gives the rider to confirm hand-over. */
  confirmationCode: (id: string) =>
    apiRequest<{ trackingId: string; confirmationCode?: string }>(
      `/parcels/${encodeURIComponent(id)}/confirmation-code`,
      { auth: true },
    ),

  retryPayment: (id: string, callbackUrl: string) =>
    apiRequest<{ authorizationUrl: string }>(`/parcels/${encodeURIComponent(id)}/retry-payment`, {
      method: "POST",
      auth: true,
      body: { callbackUrl },
    }),

  retryBatchPayment: (batchId: string, callbackUrl: string) =>
    apiRequest<{ authorizationUrl: string }>(
      `/parcels/batches/${encodeURIComponent(batchId)}/retry-payment`,
      { method: "POST", auth: true, version: "v2", body: { callbackUrl } },
    ),

  cancel: (id: string, reason?: string) =>
    apiRequest<Parcel>(`/parcels/${encodeURIComponent(id)}/cancel`, {
      method: "POST",
      auth: true,
      body: reason ? { reason } : {},
    }),

  track: (trackingId: string, signal?: AbortSignal) =>
    apiRequest<ParcelTracking>(`/parcels/track/${encodeURIComponent(trackingId)}`, { signal }),
};
