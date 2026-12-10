import { apiRequest } from "./client";

export interface RoomType {
  id: string;
  propertyId: string;
  name: string;
  description: string | null;
  pricePerNight: number;
  quantity: number;
  maxGuests: number;
  images: string[];
  image: string | null;
  isActive: boolean;
  /** Only set when the property was fetched with dates. */
  availableUnits?: number;
}

export interface Property {
  id: string;
  propertyType: string;
  name: string;
  slug: string;
  description: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  city: { id: string; name: string; state: string } | null;
  images: string[];
  image: string | null;
  amenities: string[];
  checkInTime: string | null;
  checkOutTime: string | null;
  rating: number;
  totalReviews: number;
  roomTypes: RoomType[];
}

export interface StayQuery {
  cityId?: string;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
}

export interface BookingQuote {
  propertyId: string;
  propertyName: string;
  roomTypeName: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  unitsBooked: number;
  guests: number;
  availableUnits: number;
  pricePerNight: number;
  subtotal: number;
  serviceFee: number;
  total: number;
}

export type BookingStatus =
  | "PENDING_PAYMENT"
  | "CONFIRMED"
  | "CHECKED_IN"
  | "CHECKED_OUT"
  | "CANCELLED"
  | "REJECTED"
  | "REFUNDED";

export interface StayBooking {
  id: string;
  bookingNumber: string;
  propertyId: string;
  propertyName: string;
  propertyImage: string | null;
  roomTypeId: string;
  roomTypeName: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  unitsBooked: number;
  guests: number;
  pricePerNight: number;
  subtotal: number;
  serviceFee: number;
  total: number;
  status: BookingStatus;
  paymentMethod: "WALLET" | "CARD";
  paymentStatus: string;
  specialRequests: string | null;
  cancellationReason: string | null;
  cancelledAt: string | null;
  cancelledBy: string | null;
  checkedInAt: string | null;
  checkedOutAt: string | null;
  createdAt: string;
}

export interface BookingRequest {
  roomTypeId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  unitsBooked: number;
}

/** Mirrors the backend's CUSTOMER_CANCELLABLE_BOOKING_STATUSES. */
export const CANCELLABLE_BOOKING_STATUSES = new Set<BookingStatus>(["PENDING_PAYMENT", "CONFIRMED"]);

export const staysApi = {
  /** Public. */
  properties: (query: StayQuery, signal?: AbortSignal) =>
    apiRequest<{ properties: Property[]; pagination: { page: number; totalPages: number } }>("/properties", {
      query: { limit: 20, ...query },
      signal,
    }),

  /** Public. With dates, each room type carries `availableUnits`. */
  property: (id: string, dates: { checkIn?: string; checkOut?: string } = {}, signal?: AbortSignal) =>
    apiRequest<Property>(`/properties/${encodeURIComponent(id)}`, { query: dates, signal }),

  quote: (request: BookingRequest, signal?: AbortSignal) =>
    apiRequest<BookingQuote>("/bookings/quote", { method: "POST", auth: true, body: request, signal }),

  book: (
    request: BookingRequest & {
      specialRequests?: string;
      paymentMethod: "WALLET" | "CARD";
      idempotencyKey: string;
      callbackUrl?: string;
    },
  ) =>
    apiRequest<{ booking: StayBooking; authorizationUrl?: string }>("/bookings", {
      method: "POST",
      auth: true,
      body: request,
    }),

  bookings: (page = 1, status?: BookingStatus, signal?: AbortSignal) =>
    apiRequest<{ bookings: StayBooking[]; pagination: { page: number; totalPages: number } }>("/bookings", {
      auth: true,
      query: { page, limit: 20, status },
      signal,
    }),

  booking: (id: string, signal?: AbortSignal) =>
    apiRequest<StayBooking>(`/bookings/${encodeURIComponent(id)}`, { auth: true, signal }),

  /** Starts or restarts card payment for a pending booking. */
  pay: (id: string, callbackUrl: string) =>
    apiRequest<{ authorizationUrl: string }>(`/bookings/${encodeURIComponent(id)}/payment`, {
      method: "POST",
      auth: true,
      body: { callbackUrl },
    }),

  cancel: (id: string, reason?: string) =>
    apiRequest<StayBooking>(`/bookings/${encodeURIComponent(id)}/cancel`, {
      method: "POST",
      auth: true,
      body: reason ? { reason } : {},
    }),
};
