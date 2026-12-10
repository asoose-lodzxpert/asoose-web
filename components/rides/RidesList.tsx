"use client";

import Link from "next/link";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Car, ChevronRight, Plus } from "lucide-react";
import { ridesApi } from "@/lib/api/rides";
import { formatDateTime, formatNaira } from "@/lib/format";
import { links, routes } from "@/lib/site";
import { cn } from "@/lib/utils";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Skeleton } from "@/components/ui/Skeleton";
import { addressLine } from "@/components/delivery/ParcelParts";
import { rideStatusLabel, rideStatusTone } from "./ride-status";

export function RidesList() {
  const query = useInfiniteQuery({
    queryKey: ["rides"],
    queryFn: ({ pageParam, signal }) => ridesApi.list(pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.pagination.page < last.pagination.totalPages ? last.pagination.page + 1 : undefined,
  });
  const rides = query.data?.pages.flatMap((page) => page.rides) ?? [];

  return (
    <Container className="max-w-3xl py-8 sm:py-12">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">My rides</h1>
        {rides.length > 0 && (
          <ButtonLink href={routes.ride} size="sm">
            <Plus className="size-4" aria-hidden />
            Book a ride
          </ButtonLink>
        )}
      </div>

      {query.isPending ? (
        <div className="mt-8 space-y-3" aria-busy="true">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
      ) : rides.length === 0 ? (
        <div className="flex flex-col items-center py-20 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-brand-50 text-brand-600">
            <Car className="size-7" aria-hidden />
          </span>
          <p className="mt-5 font-semibold text-ink">{query.isError ? "We couldn't load your rides." : "No rides yet"}</p>
          <p className="mt-1 text-sm text-slate-500">Rides you book on the web or in the app show up here.</p>
          <ButtonLink href={routes.ride} className="mt-6">
            Book a ride
          </ButtonLink>
        </div>
      ) : (
        <>
          <ul className="mt-8 space-y-3">
            {rides.map((ride) => (
              <li key={ride.id}>
                <Link
                  href={links.ride(ride.id)}
                  className="flex items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-slate-200/80 transition-shadow hover:shadow-lg hover:shadow-ink/5"
                >
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
                    <Car className="size-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate font-semibold text-ink">To {addressLine(ride.dropoffAddress)}</span>
                      <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold", rideStatusTone(ride.status))}>
                        {rideStatusLabel(ride.status)}
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate text-sm text-slate-500">From {addressLine(ride.pickupAddress)}</span>
                    <span className="block text-xs text-slate-400">
                      {ride.fare !== null && `${formatNaira(ride.fare)} · `}
                      {formatDateTime(ride.scheduledAt ?? ride.createdAt)}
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
