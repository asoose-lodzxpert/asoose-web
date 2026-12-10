import type { BookingStatus } from "@/lib/api/stays";
import { toYmd } from "@/lib/format";

/** Booking statuses, dates and search params shared by the stay pages. */

const LABELS: Record<BookingStatus, string> = {
  PENDING_PAYMENT: "Pending payment",
  CONFIRMED: "Confirmed",
  CHECKED_IN: "Checked in",
  CHECKED_OUT: "Completed",
  CANCELLED: "Cancelled",
  REJECTED: "Declined",
  REFUNDED: "Refunded",
};

export const bookingStatusLabel = (status: BookingStatus) => LABELS[status] ?? status;

export function bookingStatusTone(status: BookingStatus): string {
  if (status === "CANCELLED" || status === "REJECTED" || status === "REFUNDED") return "bg-red-50 text-red-700";
  if (status === "PENDING_PAYMENT") return "bg-amber-50 text-amber-700";
  if (status === "CHECKED_OUT") return "bg-slate-100 text-slate-700";
  return "bg-emerald-50 text-emerald-700";
}

const addDays = (date: Date, days: number) => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};

export const todayYmd = () => toYmd(new Date());

/** Check-in tonight, out tomorrow. */
export const tonight = () => ({ checkIn: toYmd(new Date()), checkOut: toYmd(addDays(new Date(), 1)) });

/** Friday to Sunday; on a weekend, from today to Monday. */
export function thisWeekend() {
  const today = new Date();
  const day = today.getDay();
  if (day === 6 || day === 0) return { checkIn: toYmd(today), checkOut: toYmd(addDays(today, day === 6 ? 2 : 1)) };
  const friday = addDays(today, 5 - day);
  return { checkIn: toYmd(friday), checkOut: toYmd(addDays(friday, 2)) };
}

export const nightsBetween = (checkIn: string, checkOut: string) =>
  Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / 86_400_000);

/** Validated dates from the URL, or nothing. */
export function readDates(params: URLSearchParams): { checkIn?: string; checkOut?: string } {
  const checkIn = params.get("in") ?? "";
  const checkOut = params.get("out") ?? "";
  const ymd = /^\d{4}-\d{2}-\d{2}$/;
  if (!ymd.test(checkIn) || !ymd.test(checkOut) || checkIn < todayYmd() || nightsBetween(checkIn, checkOut) < 1) return {};
  return { checkIn, checkOut };
}

export function readGuests(params: URLSearchParams, fallback = 1): number {
  const n = Number(params.get("guests"));
  return Number.isInteger(n) && n >= 1 && n <= 20 ? n : fallback;
}

export const propertyTypeLabel = (type: string) => type.charAt(0) + type.slice(1).toLowerCase().replace(/_/g, " ");
