import type { Ride, RideStatus } from "@/lib/api/rides";

/** Customer-facing progress for a ride, shared by the ride page and list. Mirrors the app's rules. */

export const RIDE_STEPS = [
  { key: "BOOKED", label: "Booked" },
  { key: "FINDING", label: "Finding your driver" },
  { key: "ASSIGNED", label: "Driver on the way" },
  { key: "ARRIVED", label: "Driver has arrived" },
  { key: "TRIP", label: "On your trip" },
  { key: "DONE", label: "You have arrived" },
] as const;

const STEP_OF_STATUS: Partial<Record<RideStatus, number>> = {
  PENDING: 0,
  REQUESTED: 1,
  SEARCHING_DRIVER: 1,
  SCHEDULED: 0,
  DRIVER_ASSIGNED_SCHED: 2,
  DRIVER_ASSIGNED: 2,
  DRIVER_ACCEPTED: 2,
  ACCEPTED: 2,
  PAID: 2,
  ARRIVED: 3,
  IN_PROGRESS: 4,
  COMPLETED: 5,
};

export const isRideCancelled = (status: RideStatus) => status.startsWith("CANCELLED");
export const isRideTerminal = (status: RideStatus) => isRideCancelled(status) || status === "COMPLETED";

/** Index into RIDE_STEPS, or -1 when cancelled. */
export const rideStepIndex = (status: RideStatus) => (isRideCancelled(status) ? -1 : (STEP_OF_STATUS[status] ?? 0));

const LABELS: Partial<Record<RideStatus, string>> = {
  REQUESTED: "Finding a driver",
  PENDING: "Awaiting payment",
  SEARCHING_DRIVER: "Finding a driver",
  DRIVER_ASSIGNED: "Driver assigned",
  DRIVER_ACCEPTED: "Driver on the way",
  ACCEPTED: "Driver on the way",
  PAID: "Driver on the way",
  ARRIVED: "Driver arrived",
  IN_PROGRESS: "On trip",
  COMPLETED: "Completed",
  SCHEDULED: "Scheduled",
  DRIVER_ASSIGNED_SCHED: "Scheduled · driver assigned",
  CANCELLED: "Cancelled",
  CANCELLED_BY_USER: "Cancelled",
  CANCELLED_BY_DRIVER: "Cancelled by driver",
  CANCELLED_BY_SYSTEM: "Cancelled",
  CANCELLED_SCHEDULED: "Cancelled",
};

export const rideStatusLabel = (status: RideStatus) => LABELS[status] ?? status;

export function rideStatusTone(status: RideStatus): string {
  if (isRideCancelled(status)) return "bg-red-50 text-red-700";
  if (status === "COMPLETED") return "bg-emerald-50 text-emerald-700";
  if (status === "SCHEDULED" || status === "PENDING") return "bg-amber-50 text-amber-700";
  return "bg-brand-50 text-brand-700";
}

/** The app's header line for a ride. */
export function rideHeadline(ride: Ride): string {
  const s = ride.status;
  if (isRideCancelled(s)) return "Ride cancelled";
  if (s === "COMPLETED") return "You have arrived";
  if (s === "SCHEDULED" || s === "DRIVER_ASSIGNED_SCHED") return "Ride scheduled";
  if (awaitingCardPayment(ride) && s === "PENDING") return "Almost there";
  if (s === "PENDING" || s === "REQUESTED" || s === "SEARCHING_DRIVER") return "Finding your driver";
  if (s === "ARRIVED") return "Your driver has arrived";
  if (s === "IN_PROGRESS") return "Enjoy your ride";
  if (ride.driver) return "Your driver is assigned";
  return "Ride details";
}

const paid = (ride: Ride) => (ride.paymentStatus ?? "").toUpperCase() === "COMPLETED";

/** A pay-on-arrival ride that hasn't been paid yet can be paid by card. */
export const awaitingPayOnArrival = (ride: Ride) =>
  ride.paymentMethod === "PAY_ON_ARRIVAL" && !paid(ride) && !isRideTerminal(ride.status);

/** A card ride whose checkout was abandoned; retry-payment issues a new link. */
export const awaitingCardPayment = (ride: Ride) =>
  ride.paymentMethod === "CARD" && (ride.paymentStatus ?? "").toUpperCase() === "PENDING" && !isRideTerminal(ride.status);

/** The pickup code authorises the start of the trip; not needed once underway. */
export function canGetPickupCode(ride: Ride): boolean {
  if (isRideTerminal(ride.status) || !ride.driver || ride.status === "IN_PROGRESS") return false;
  return ride.paymentMethod === "PAY_ON_ARRIVAL" || paid(ride);
}

/** Before pickup the driver is heading to the customer. */
export const driverApproaching = (status: RideStatus) =>
  ["DRIVER_ASSIGNED", "DRIVER_ACCEPTED", "ACCEPTED", "PAID", "ARRIVED"].includes(status);

export const PAYMENT_LABEL: Record<string, string> = {
  WALLET: "Asoose wallet",
  CARD: "Card",
  PAY_ON_ARRIVAL: "Pay on arrival",
};

export const CANCEL_REASONS = ["Changed my mind", "Waiting too long", "Booked by mistake", "Found another ride"];
