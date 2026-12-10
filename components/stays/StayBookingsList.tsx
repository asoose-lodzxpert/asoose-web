"use client";

import Link from "next/link";
import { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { BedDouble, ChevronRight } from "lucide-react";
import { staysApi, type BookingStatus } from "@/lib/api/stays";
import { formatDay, formatNaira } from "@/lib/format";
import { links, routes } from "@/lib/site";
import { cn } from "@/lib/utils";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { Skeleton } from "@/components/ui/Skeleton";
import { bookingStatusLabel, bookingStatusTone } from "./stay-utils";

const FILTERS: { value: BookingStatus | undefined; label: string }[] = [
  { value: undefined, label: "All" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "PENDING_PAYMENT", label: "Pending" },
  { value: "CANCELLED", label: "Cancelled" },
];

export function StayBookingsList() {
  const [status, setStatus] = useState<BookingStatus | undefined>(undefined);
  const query = useInfiniteQuery({
    queryKey: ["stay-bookings", status],
    queryFn: ({ pageParam, signal }) => staysApi.bookings(pageParam, status, signal),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.pagination.page < last.pagination.totalPages ? last.pagination.page + 1 : undefined,
  });
  const bookings = query.data?.pages.flatMap((page) => page.bookings) ?? [];

  return (
    <Container className="max-w-3xl py-8 sm:py-12">
      <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">My stays</h1>
      <div className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="group" aria-label="Filter bookings">
        {FILTERS.map((filter) => (
          <button
            key={filter.label}
            type="button"
            onClick={() => setStatus(filter.value)}
            aria-pressed={status === filter.value}
            className={cn(
              "shrink-0 rounded-full px-4 py-2 text-sm font-medium ring-1 transition-colors",
              status === filter.value ? "bg-ink text-white ring-ink" : "bg-white text-slate-700 ring-slate-200 hover:bg-slate-50",
            )}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {query.isPending ? (
        <div className="mt-6 space-y-3" aria-busy="true">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="flex flex-col items-center py-20 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-brand-50 text-brand-600">
            <BedDouble className="size-7" aria-hidden />
          </span>
          <p className="mt-5 font-semibold text-ink">
            {query.isError ? "We couldn't load your bookings." : status ? `No ${bookingStatusLabel(status).toLowerCase()} stays` : "No stays booked yet"}
          </p>
          <p className="mt-1 text-sm text-slate-500">Your bookings will appear here once you book a stay.</p>
          <ButtonLink href={routes.stays} className="mt-6">
            Browse stays
          </ButtonLink>
        </div>
      ) : (
        <>
          <ul className="mt-6 space-y-3">
            {bookings.map((booking) => (
              <li key={booking.id}>
                <Link
                  href={links.stayBooking(booking.id)}
                  className="flex items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-slate-200/80 transition-shadow hover:shadow-lg hover:shadow-ink/5"
                >
                  <RemoteImage src={booking.propertyImage} alt="" className="size-14 shrink-0 rounded-xl" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate font-semibold text-ink">{booking.propertyName}</span>
                      <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold", bookingStatusTone(booking.status))}>
                        {bookingStatusLabel(booking.status)}
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate text-sm text-slate-500">
                      {formatDay(booking.checkIn)} – {formatDay(booking.checkOut)} · {booking.roomTypeName}
                    </span>
                    <span className="block text-xs text-slate-400">
                      {formatNaira(booking.total)} · {booking.bookingNumber}
                    </span>
                  </span>
                  <ChevronRight className="size-5 shrink-0 text-slate-400" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
          {query.hasNextPage && (
            <div className="mt-8 flex justify-center">
              <Button variant="secondary" onClick={() => void query.fetchNextPage()} loading={query.isFetchingNextPage}>
                Load more
              </Button>
            </div>
          )}
        </>
      )}
    </Container>
  );
}
