"use client";

import Link from "next/link";
import { useInfiniteQuery } from "@tanstack/react-query";
import { ChevronRight, Receipt } from "lucide-react";
import { ordersApi } from "@/lib/api/orders";
import { formatDateTime, formatNaira } from "@/lib/format";
import { links, routes } from "@/lib/site";
import { cn } from "@/lib/utils";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { Skeleton } from "@/components/ui/Skeleton";
import { statusLabel, statusTone } from "./order-status";

export function OrdersList() {
  const query = useInfiniteQuery({
    queryKey: ["orders"],
    queryFn: ({ pageParam, signal }) => ordersApi.list(pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.pagination.page < last.pagination.totalPages ? last.pagination.page + 1 : undefined,
  });

  const orders = query.data?.pages.flatMap((page) => page.orders) ?? [];

  return (
    <Container className="max-w-3xl py-8 sm:py-12">
      <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">My orders</h1>

      {query.isPending ? (
        <div className="mt-8 space-y-3" aria-busy="true">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="flex flex-col items-center py-20 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-brand-50 text-brand-600">
            <Receipt className="size-7" aria-hidden />
          </span>
          <p className="mt-5 font-semibold text-ink">
            {query.isError ? "We couldn't load your orders." : "No orders yet"}
          </p>
          <p className="mt-1 text-sm text-slate-500">Your orders from the web and the app show up here.</p>
          <ButtonLink href={routes.shop} className="mt-6">
            Start shopping
          </ButtonLink>
        </div>
      ) : (
        <>
          <ul className="mt-8 space-y-3">
            {orders.map((order) => {
              const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
              return (
                <li key={order.id}>
                  <Link
                    href={links.order(order.id)}
                    className="flex items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-slate-200/80 transition-shadow hover:shadow-lg hover:shadow-ink/5"
                  >
                    <RemoteImage src={order.vendor.image} alt="" className="size-14 shrink-0 rounded-xl" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate font-semibold text-ink">{order.vendor.name ?? "Order"}</span>
                        <span
                          className={cn(
                            "shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold",
                            statusTone(order.status),
                          )}
                        >
                          {statusLabel(order.status)}
                        </span>
                      </span>
                      <span className="mt-0.5 block text-sm text-slate-500">
                        {itemCount} {itemCount === 1 ? "item" : "items"} · {formatNaira(order.pricing.total)}
                      </span>
                      <span className="block text-xs text-slate-400">{formatDateTime(order.createdAt)}</span>
                    </span>
                    <ChevronRight className="size-5 shrink-0 text-slate-400" aria-hidden />
                  </Link>
                </li>
              );
            })}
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
