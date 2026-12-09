"use client";

import Link from "next/link";
import { useInfiniteQuery } from "@tanstack/react-query";
import { ChevronRight, Package, Plus } from "lucide-react";
import { parcelsApi } from "@/lib/api/parcels";
import { formatDateTime, formatNaira } from "@/lib/format";
import { links, routes } from "@/lib/site";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Skeleton } from "@/components/ui/Skeleton";
import { addressLine, ParcelStatusBadge } from "./ParcelParts";
import { sizeLabel } from "./parcel-status";

export function DeliveriesList() {
  const query = useInfiniteQuery({
    queryKey: ["parcels"],
    queryFn: ({ pageParam, signal }) => parcelsApi.list(pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.pagination.page < last.pagination.totalPages ? last.pagination.page + 1 : undefined,
  });

  const parcels = query.data?.pages.flatMap((page) => page.parcels) ?? [];

  return (
    <Container className="max-w-3xl py-8 sm:py-12">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">My deliveries</h1>
        {parcels.length > 0 && (
          <ButtonLink href={routes.send} size="sm">
            <Plus className="size-4" aria-hidden />
            Send a package
          </ButtonLink>
        )}
      </div>

      {query.isPending ? (
        <div className="mt-8 space-y-3" aria-busy="true">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
      ) : parcels.length === 0 ? (
        <div className="flex flex-col items-center py-20 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-brand-50 text-brand-600">
            <Package className="size-7" aria-hidden />
          </span>
          <p className="mt-5 font-semibold text-ink">
            {query.isError ? "We couldn't load your deliveries." : "No deliveries yet"}
          </p>
          <p className="mt-1 text-sm text-slate-500">Packages you send from the web or the app show up here.</p>
          <ButtonLink href={routes.send} className="mt-6">
            Send a package
          </ButtonLink>
        </div>
      ) : (
        <>
          <ul className="mt-8 space-y-3">
            {parcels.map((parcel) => (
              <li key={parcel.id}>
                <Link
                  href={links.delivery(parcel.id)}
                  className="flex items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-slate-200/80 transition-shadow hover:shadow-lg hover:shadow-ink/5"
                >
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
                    <Package className="size-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate font-semibold text-ink">To {parcel.recipientName}</span>
                      <ParcelStatusBadge status={parcel.status} />
                    </span>
                    <span className="mt-0.5 block truncate text-sm text-slate-500">
                      {addressLine(parcel.dropoffAddress)}
                    </span>
                    <span className="block text-xs text-slate-400">
                      {sizeLabel(parcel.size)}
                      {parcel.fare !== null && ` · ${formatNaira(parcel.fare)}`} ·{" "}
                      {formatDateTime(parcel.scheduledAt ?? parcel.createdAt)}
                    </span>
                  </span>
                  <ChevronRight className="size-5 shrink-0 text-slate-400" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
          {query.hasNextPage && (
            <div className="mt-8 flex justify-center">
              <Button
                variant="secondary"
                onClick={() => void query.fetchNextPage()}
                loading={query.isFetchingNextPage}
              >
                Load more
              </Button>
            </div>
          )}
        </>
      )}
    </Container>
  );
}
