"use client";

import { useSearchParams } from "next/navigation";
import { useInfiniteQuery } from "@tanstack/react-query";
import { catalogApi } from "@/lib/api/catalog";
import { humanize } from "@/lib/format";
import { useLocation } from "@/lib/location/location-provider";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Skeleton } from "@/components/ui/Skeleton";
import { StorefrontCard } from "./StorefrontCard";

const PAGE_SIZE = 18;
const GRID = "grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3";

/** All storefronts near the visitor, optionally filtered to one store type. */
export function StoresView() {
  const type = useSearchParams().get("type") || undefined;
  const { params, label } = useLocation();

  const query = useInfiniteQuery({
    queryKey: ["storefronts", type, params],
    queryFn: ({ pageParam, signal }) =>
      catalogApi.storefronts({ ...params!, type, page: pageParam, limit: PAGE_SIZE }, signal),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.pagination.page < last.pagination.totalPages ? last.pagination.page + 1 : undefined,
    enabled: params !== null,
  });

  const stores = query.data?.pages.flatMap((page) => page.storefronts) ?? [];
  const title = type ? humanize(type) : "All places";

  return (
    <Container className="py-8 sm:py-10">
      <title>{`${title} · Asoose`}</title>
      <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{title}</h1>
      <p className="mt-1 text-slate-500">Delivering in {label}</p>

      {query.isPending ? (
        <div className={`${GRID} mt-8`} aria-busy="true">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i}>
              <Skeleton className="aspect-[16/9] w-full rounded-2xl" />
              <Skeleton className="mt-3 h-5 w-2/3" />
              <Skeleton className="mt-2 h-4 w-1/2" />
            </div>
          ))}
        </div>
      ) : stores.length === 0 ? (
        <p className="py-20 text-center text-slate-500">
          {query.isError ? "We couldn't load places right now." : `No places here yet in ${label}.`}
        </p>
      ) : (
        <>
          <div className={`${GRID} mt-8`}>
            {stores.map((store) => (
              <StorefrontCard key={store.id} store={store} />
            ))}
          </div>
          {query.hasNextPage && (
            <div className="mt-10 flex justify-center">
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
