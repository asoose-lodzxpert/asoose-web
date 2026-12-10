import { apiRequest } from "./client";

export type PaymentMethod = "WALLET" | "CARD";

export interface OrderPricing {
  subtotal: number;
  deliveryFee: number;
  serviceFee: number;
  vat: number;
  discount: number;
  total: number;
  minimumOrder: number;
  meetsMinimumOrder: boolean;
}

export interface OrderQuote {
  orderKind: "RESTAURANT" | "STORE";
  restaurantName?: string;
  storeName?: string;
  itemCount: number;
  pricing: OrderPricing;
}

export interface CheckoutResult {
  orderId: string;
  orderNumber: string;
  status: string;
  paymentMethod: PaymentMethod;
  paymentStatus: string;
  authorizationUrl?: string;
}

export interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
  image: string | null;
}

export interface Order {
  id: string;
  orderNumber: string;
  status: string;
  paymentMethod: PaymentMethod;
  paymentStatus: string;
  subtotal: number;
  deliveryFee: number;
  serviceFee: number;
  vat: number;
  discount: number;
  total: number;
  deliveryNote: string | null;
  restaurantName: string | null;
  storeName?: string | null;
  items: OrderItem[];
  createdAt: string;
  estimatedDeliveryAt: string | null;
  authorizationUrl?: string | null;
}

export interface OrderSummary {
  id: string;
  orderNumber: string;
  status: string;
  vendor: { name: string | null; image: string | null };
  items: OrderItem[];
  pricing: { total: number };
  createdAt: string;
}

export interface CheckoutInput {
  deliveryAddressId: string;
  paymentMethod: PaymentMethod;
  deliveryNote?: string;
  idempotencyKey: string;
  /** Where Paystack returns the customer after a card payment. */
  callbackUrl?: string;
}

export const ordersApi = {
  quote: (deliveryAddressId: string, signal?: AbortSignal) =>
    apiRequest<OrderQuote>("/orders/quote", {
      method: "POST",
      auth: true,
      body: { deliveryAddressId },
      signal,
    }),

  checkout: (input: CheckoutInput) =>
    apiRequest<CheckoutResult>("/orders/checkout", { method: "POST", auth: true, body: input }),

  get: (orderId: string, signal?: AbortSignal) =>
    apiRequest<Order>(`/orders/${encodeURIComponent(orderId)}`, { auth: true, signal }),

  list: (page = 1, signal?: AbortSignal) =>
    apiRequest<{ orders: OrderSummary[]; pagination: { page: number; totalPages: number } }>(
      "/orders",
      { auth: true, query: { page, limit: 20 }, signal },
    ),

  /**
   * Confirms a Paystack payment after the redirect back. Says what was paid
   * for: an order, one delivery (`parcelId`) or several (`batchId`).
   */
  verifyPayment: (reference: string) =>
    apiRequest<{
      status: string;
      purpose?: string;
      orderId: string | null;
      parcelId?: string | null;
      batchId?: string;
      rideId?: string | null;
      bookingId?: string | null;
    }>(
      `/payments/verify/${encodeURIComponent(reference)}`,
      { auth: true },
    ),
};

/** Statuses after which an order no longer changes. */
export const FINAL_ORDER_STATUSES = new Set([
  "DELIVERED",
  "COMPLETED",
  "CANCELLED",
  "REJECTED",
  "REFUNDED",
]);
