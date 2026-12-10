import { apiRequest } from "./client";
import type { Surcharge } from "./parcels";

export type RidePaymentMethod = "WALLET" | "CARD" | "PAY_ON_ARRIVAL";

export type RideStatus =
  | "REQUESTED"
  | "PENDING"
  | "SEARCHING_DRIVER"
  | "DRIVER_ASSIGNED"
  | "DRIVER_ACCEPTED"
  | "ACCEPTED"
  | "ARRIVED"
  | "PAID"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "SCHEDULED"
  | "DRIVER_ASSIGNED_SCHED"
  | "CANCELLED"
  | "CANCELLED_BY_USER"
  | "CANCELLED_BY_DRIVER"
  | "CANCELLED_BY_SYSTEM"
  | "CANCELLED_SCHEDULED";

export interface RidePoint {
  latitude: number;
  longitude: number;
  address: string;
}

export interface RideAddress {
  street: string;
  city: string;
  state: string;
  latitude: number;
  longitude: number;
  address: string | null;
}

export interface RideEstimate {
  distanceKm: number;
  estimatedDurationMinutes: number;
  fare: number;
  popularRoute: { name: string; fixedPrice?: number | null } | null;
  surcharge: Surcharge | null;
}

export interface RideDriver {
  name: string;
  vehicleType?: string;
  phone: string | null;
  rating?: number;
}

export interface Ride {
  id: string;
  trackingId: string;
  status: RideStatus;
  pickupAddress: RideAddress | null;
  dropoffAddress: RideAddress | null;
  fare: number | null;
  surchargeMultiplier?: number;
  surchargeReason?: string | null;
  distance: number | null;
  duration?: number | null;
  paymentMethod: RidePaymentMethod | null;
  paymentStatus: string | null;
  isScheduled: boolean;
  scheduledAt: string | null;
  vehicleType: string | null;
  bookedForOther: boolean;
  passengerName: string | null;
  passengerPhone: string | null;
  passengerEmail: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  cancelledAt?: string | null;
  cancelReason?: string | null;
  createdAt: string;
  driver: RideDriver | null;
}

export interface BookRideInput {
  pickup: RidePoint;
  dropoff: RidePoint;
  paymentMethod: RidePaymentMethod;
  vehicleType?: string;
  isScheduled?: boolean;
  scheduledAt?: string;
  bookedForOther?: boolean;
  passengerName?: string;
  passengerPhone?: string;
  passengerEmail?: string;
  idempotencyKey: string;
  expectedFare?: number;
  callbackUrl?: string;
}

/** Statuses after which a ride no longer changes. */
export const FINAL_RIDE_STATUSES = new Set<RideStatus>([
  "COMPLETED",
  "CANCELLED",
  "CANCELLED_BY_USER",
  "CANCELLED_BY_DRIVER",
  "CANCELLED_BY_SYSTEM",
  "CANCELLED_SCHEDULED",
]);

/** Mirrors the backend's CUSTOMER_CANCELLABLE_RIDE_STATUSES. */
export const CANCELLABLE_RIDE_STATUSES = new Set<RideStatus>([
  "REQUESTED",
  "PENDING",
  "SEARCHING_DRIVER",
  "DRIVER_ASSIGNED",
  "SCHEDULED",
  "DRIVER_ASSIGNED_SCHED",
]);

const toPoint = ({ latitude, longitude, address }: RidePoint) => ({ latitude, longitude, address });

export const ridesApi = {
  estimate: (route: { pickup: RidePoint; dropoff: RidePoint; vehicleType?: string }, signal?: AbortSignal) =>
    apiRequest<RideEstimate>("/rides/estimate", {
      method: "POST",
      auth: true,
      body: { pickup: toPoint(route.pickup), dropoff: toPoint(route.dropoff), vehicleType: route.vehicleType },
      signal,
    }),

  book: (input: BookRideInput) =>
    apiRequest<{ ride: Ride; authorizationUrl?: string }>("/rides", {
      method: "POST",
      auth: true,
      body: { ...input, pickup: toPoint(input.pickup), dropoff: toPoint(input.dropoff) },
    }),

  list: (page = 1, signal?: AbortSignal) =>
    apiRequest<{ rides: Ride[]; pagination: { page: number; totalPages: number } }>("/rides", {
      auth: true,
      query: { page, limit: 20 },
      signal,
    }),

  get: (id: string, signal?: AbortSignal) =>
    apiRequest<Ride>(`/rides/${encodeURIComponent(id)}`, { auth: true, signal }),

  /** Code the customer shows the driver to start the trip. */
  pickupCode: (id: string) =>
    apiRequest<{ pickupCode?: string }>(`/rides/${encodeURIComponent(id)}/pickup-code`, { auth: true }),

  /** Card checkout for a pay-on-arrival ride. */
  checkout: (id: string, callbackUrl: string) =>
    apiRequest<{ authorizationUrl: string }>(`/rides/${encodeURIComponent(id)}/checkout`, {
      method: "POST",
      auth: true,
      body: { callbackUrl },
    }),

  /** New checkout link for a card ride that was never paid for. */
  retryPayment: (id: string, callbackUrl: string) =>
    apiRequest<{ authorizationUrl: string }>(`/rides/${encodeURIComponent(id)}/retry-payment`, {
      method: "POST",
      auth: true,
      body: { callbackUrl },
    }),

  cancel: (id: string, reason?: string) =>
    apiRequest<Ride>(`/rides/${encodeURIComponent(id)}/cancel`, {
      method: "POST",
      auth: true,
      body: reason ? { reason } : {},
    }),
};
