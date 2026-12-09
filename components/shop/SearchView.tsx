"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { SearchX } from "lucide-react";
import { catalogApi, type SearchKind } from "@/lib/api/catalog";
import { dishToCartItem, productToCartItem } from "@/lib/cart/item-input";
import { useLocation } from "@/lib/location/location-provider";
import { links } from "@/lib/site";
import { cn } from "@/lib/utils";
import { Container } from "@/components/ui/Container";
import { Skeleton } from "@/components/ui/Skeleton";
import { ItemCard } from "./ItemCard";
import { SearchBox } from "./SearchBox";

const TABS: { kind: SearchKind; label: string }[] = [
  { kind: "ALL", label: "All" },
  { kind: "DISH", label: "Dishes" },
  { kind: "PRODUCT", label: "Products" },
];

const GRID = "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4";

export function SearchView() {
  const searchParams = useSearchParams();
  const q = (searchParams.get("q") ?? "").trim();
  const rawKind = searchParams.get("kind");
  const kind: SearchKind = rawKind === "DISH" || rawKind === "PRODUCT" ? rawKind : "ALL";
  const { params, label } = useLocation();

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["search", q, kind, params],
    queryFn: ({ signal }) => catalogApi.search({ ...params!, q, kind, limit: 24 }, signal),
    enabled: q.length > 0 && params !== null,
  });

  const dishes = data?.dishes?.items ?? [];
  const products = data?.products?.items ?? [];

  return (
    <Container className="py-8 sm:py-10">
      <title>{q ? `“${q}” · Search · Asoose` : "Search · Asoose"}</title>
      {/* key resets the input when the query changes from elsewhere, e.g. the header search. */}
      <SearchBox key={q} defaultValue={q} size="lg" autoFocus={!q} className="max-w-2xl" />

      {!q ? (
        <p className="py-20 text-center text-slate-500">
          Search for dishes, groceries, pharmacy items and more in {label}.
        </p>
      ) : (
        <>
          <nav aria-label="Result type" className="mt-6 flex gap-2">
            {TABS.map((tab) => (
              <Link
                key={tab.kind}
                href={links.search(q, tab.kind === "ALL" ? undefined : tab.kind)}
                aria-current={tab.kind === kind ? "page" : undefined}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-medium transition-colors",
                  tab.kind === kind ? "bg-ink text-white" : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50",
                )}
              >
                {tab.label}
              </Link>
            ))}
          </nav>

          {isPending ? (
            <div className={cn(GRID, "mt-8")} aria-busy="true">
              {Array.from({ length: 8 }, (_, i) => (
                <div key={i}>
                  <Skeleton className="aspect-[4/3] w-full rounded-2xl" />
                  <Skeleton className="mt-3 h-4 w-3/4" />
                  <Skeleton className="mt-2 h-4 w-1/3" />
                </div>
              ))}
            </div>
          ) : isError ? (
            <div className="py-20 text-center text-slate-500">
              <p>Search isn&apos;t working right now.</p>
              <button
                type="button"
                onClick={() => void refetch()}
                className="mt-3 font-semibold text-brand-600 hover:text-brand-700"
              >
                Try again
              </button>
            </div>
          ) : dishes.length === 0 && products.length === 0 ? (
            <div className="flex flex-col items-center py-20 text-center">
              <SearchX className="size-10 text-slate-300" aria-hidden />
              <p className="mt-4 font-semibold text-ink">No results for “{q}”</p>
              <p className="mt-1 text-sm text-slate-500">Check the spelling or try something more general.</p>
            </div>
          ) : (
            <div className="mt-8 space-y-12">
              {dishes.length > 0 && (
                <section aria-labelledby="dish-results">
                  {kind === "ALL" && (
                    <h2 id="dish-results" className="mb-5 text-xl font-bold text-ink">
                      Dishes
                    </h2>
                  )}
                  <div className={GRID}>
                    {dishes.map((dish) => (
                      <ItemCard
                        key={dish.id}
                        item={dishToCartItem(dish)}
                        href={links.dish(dish.id)}
                        subtitle={dish.store?.name}
                        available={dish.store?.isOpen ?? true}
                      />
                    ))}
                  </div>
                </section>
              )}
              {products.length > 0 && (
                <section aria-labelledby="product-results">
                  {kind === "ALL" && (
                    <h2 id="product-results" className="mb-5 text-xl font-bold text-ink">
                      Products
                    </h2>
                  )}
                  <div className={GRID}>
                    {products.map((product) => (
                      <ItemCard
                        key={product.id}
                        item={productToCartItem(product)}
                        href={links.product(product.slug || product.id)}
                        subtitle={product.store?.name}
                        comparePrice={product.comparePrice}
                        available={product.store?.isOpen ?? true}
                      />
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </>
      )}
    </Container>
  );
}
