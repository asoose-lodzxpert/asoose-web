/** Customer-facing progress for an order, shared by the order page and list. */

export const ORDER_STEPS = [
  { key: "PLACED", label: "Order placed" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "PREPARING", label: "Being prepared" },
  { key: "ON_THE_WAY", label: "On the way" },
  { key: "DELIVERED", label: "Delivered" },
] as const;

const STEP_OF_STATUS: Record<string, number> = {
  PENDING: 0,
  PAYMENT_PENDING: 0,
  CONFIRMED: 1,
  ACCEPTED: 1,
  PREPARING: 2,
  READY: 2,
  READY_FOR_PICKUP: 2,
  DISPATCHED: 3,
  PICKED_UP: 3,
  IN_TRANSIT: 3,
  OUT_FOR_DELIVERY: 3,
  DELIVERED: 4,
  COMPLETED: 4,
};

export const FAILED_STATUSES = new Set(["CANCELLED", "REJECTED", "REFUNDED"]);

/** Index into ORDER_STEPS, or -1 when the order was cancelled, rejected or refunded. */
export function stepIndex(status: string): number {
  if (FAILED_STATUSES.has(status)) return -1;
  return STEP_OF_STATUS[status] ?? 0;
}

const LABELS: Record<string, string> = {
  PENDING: "Placed",
  PAYMENT_PENDING: "Awaiting payment",
  CONFIRMED: "Confirmed",
  ACCEPTED: "Confirmed",
  PREPARING: "Preparing",
  READY: "Ready",
  READY_FOR_PICKUP: "Ready",
  DISPATCHED: "On the way",
  PICKED_UP: "On the way",
  IN_TRANSIT: "On the way",
  OUT_FOR_DELIVERY: "On the way",
  DELIVERED: "Delivered",
  COMPLETED: "Delivered",
  CANCELLED: "Cancelled",
  REJECTED: "Declined",
  REFUNDED: "Refunded",
};

export const statusLabel = (status: string) => LABELS[status] ?? status;

export function statusTone(status: string): string {
  if (FAILED_STATUSES.has(status)) return "bg-red-50 text-red-700";
  if (status === "DELIVERED" || status === "COMPLETED") return "bg-emerald-50 text-emerald-700";
  return "bg-brand-50 text-brand-700";
}
