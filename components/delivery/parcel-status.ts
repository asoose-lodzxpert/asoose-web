import type { ParcelSize, ParcelStatus, Surcharge } from "@/lib/api/parcels";

/** Customer-facing progress for a delivery, shared by the delivery, list and tracking pages. */

export const SIZE_OPTIONS: { value: ParcelSize; label: string; description: string }[] = [
  { value: "SMALL", label: "Small", description: "Documents & small items" },
  { value: "MEDIUM", label: "Medium", description: "Boxes & bags" },
  { value: "LARGE", label: "Large", description: "Furniture & bulk" },
];

export const sizeLabel = (size: ParcelSize) =>
  `${SIZE_OPTIONS.find((o) => o.value === size)?.label ?? "Small"} package`;

export function surchargeNote(surcharge: Surcharge): string {
  const why = surcharge.reason === "NIGHT" ? "Night-time" : surcharge.reason === "RAIN" ? "Rainy-weather" : "Busy-time";
  return `${why} pricing applies (×${surcharge.multiplier.toFixed(1)}).`;
}

export const PARCEL_STEPS = [
  { key: "BOOKED", label: "Booked" },
  { key: "FINDING", label: "Finding a rider" },
  { key: "COMING", label: "Rider on the way" },
  { key: "PICKED_UP", label: "Picked up" },
  { key: "IN_TRANSIT", label: "In transit" },
  { key: "DELIVERED", label: "Delivered" },
] as const;

const STEP_OF_STATUS: Record<ParcelStatus, number> = {
  SCHEDULED: 0,
  PENDING: 0,
  SEARCHING_RIDER: 1,
  RIDER_ASSIGNED: 2,
  RIDER_ACCEPTED: 2,
  PICKED_UP: 3,
  IN_TRANSIT: 4,
  DELIVERED: 5,
  CANCELLED_BY_USER: -1,
  CANCELLED_BY_RIDER: -1,
  CANCELLED_BY_SYSTEM: -1,
};

export const isCancelled = (status: ParcelStatus) => status.startsWith("CANCELLED");

/** Index into PARCEL_STEPS, or -1 when the delivery was cancelled. */
export const parcelStepIndex = (status: ParcelStatus) => STEP_OF_STATUS[status] ?? 0;

const LABELS: Record<ParcelStatus, string> = {
  SCHEDULED: "Scheduled",
  PENDING: "Booked",
  SEARCHING_RIDER: "Finding a rider",
  RIDER_ASSIGNED: "Rider assigned",
  RIDER_ACCEPTED: "Rider on the way",
  PICKED_UP: "Picked up",
  IN_TRANSIT: "In transit",
  DELIVERED: "Delivered",
  CANCELLED_BY_USER: "Cancelled",
  CANCELLED_BY_RIDER: "Cancelled by rider",
  CANCELLED_BY_SYSTEM: "Cancelled",
};

export const parcelStatusLabel = (status: ParcelStatus) => LABELS[status] ?? status;

export function parcelStatusTone(status: ParcelStatus): string {
  if (isCancelled(status)) return "bg-red-50 text-red-700";
  if (status === "DELIVERED") return "bg-emerald-50 text-emerald-700";
  if (status === "SCHEDULED") return "bg-amber-50 text-amber-700";
  return "bg-brand-50 text-brand-700";
}
