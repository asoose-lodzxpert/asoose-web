"use client";

import { useSearchParams } from "next/navigation";
import { useDeferredValue, useState } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { MapPin, Search } from "lucide-react";
import { ApiError } from "@/lib/api/client";
import { catalogApi, type MenuItem, type StorefrontDetail } from "@/lib/api/catalog";
import { menuItemToCartItem, storeProductToCartItem } from "@/lib/cart/item-input";
import type { VendorRef } from "@/lib/cart/guest-cart";
import { formatNaira } from "@/lib/format";
import { links } from "@/lib/site";
import { cn } from "@/lib/utils";
import { BackButton } from "@/components/ui/BackButton";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { Skeleton } from "@/components/ui/Skeleton";
import { ItemCard } from "./ItemCard";
import { NotFoundState } from "./NotFoundState";
import { ShareButton } from "./ShareButton";
import { StoreMeta } from "./StorefrontCard";

export function StoreView() {
  const slug = useSearchParams().get("slug") ?? "";

  const { data: store, error, isPending } = useQuery({
    queryKey: ["storefront", slug],
    queryFn: ({ signal }) => catalogApi.storefront(slug, signal),
    enabled: Boolean(slug),
  });

  if (!slug || (error instanceof ApiError && [400, 404].includes(error.status))) {
    return (
      <NotFoundState
        title="We couldn't find this store"
        description="It may have moved or closed down. Find other great places near you."
      />
    );
  }
  if (isPending || !store) return <StoreSkeleton />;

  const vendor: VendorRef = { id: store.id, name: store.name, slug: store.slug };

  return (
    <div className="pb-28">
      <title>{`${store.name} · Asoose`}</title>
      <StoreHeader store={store} />
      {store.kind === "RESTAURANT" ? (
        <RestaurantMenu store={store} vendor={vendor} />
      ) : (
        <StoreProducts store={store} vendor={vendor} />
      )}
    </div>
  );
}

function StoreHeader({ store }: { store: StorefrontDetail }) {
  const hasMinOrder = store.minOrder != null && store.minOrder > 0;

  return (
    <>
      <div className="relative h-36 overflow-hidden bg-gradient-to-br from-brand-500 to-brand-800 sm:h-60">
        {store.banner && <RemoteImage src={store.banner} alt="" eager className="size-full" />}
        <div className="absolute inset-0 bg-gradient-to-t from-ink/40 via-transparent to-transparent" />
        <Container className="absolute inset-x-0 top-4">
          <BackButton variant="overlay" fallbackHref={links.vendors()} />
        </Container>
      </div>

      {/* Details card overlapping the banner, so the name always sits on white. */}
      <Container>
        <div className="relative -mt-12 rounded-3xl bg-white p-5 shadow-xl shadow-ink/5 ring-1 ring-slate-200/70 sm:-mt-20 sm:p-6">
          <ShareButton title={store.name} className="absolute right-4 top-4 sm:right-5 sm:top-5" />
          {/* Phones: logo on its own row so the name gets the full width. */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-5">
            <RemoteImage
              src={store.logo}
              alt=""
              eager
              className="-mt-14 size-20 shrink-0 rounded-2xl shadow-lg ring-4 ring-white sm:mt-0 sm:size-24"
            />
            <div className="min-w-0 flex-1 sm:pr-12">
              <h1
                title={store.name}
                className="line-clamp-3 break-words text-xl font-bold leading-tight tracking-tight text-ink sm:line-clamp-2 sm:text-3xl"
              >
                {store.name}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                    store.isOpen ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600",
                  )}
                >
                  <span
                    className={cn("size-1.5 rounded-full", store.isOpen ? "bg-emerald-500" : "bg-slate-400")}
                    aria-hidden
                  />
                  {store.isOpen ? "Open now" : "Closed"}
                </span>
                <StoreMeta store={store} />
              </div>
            </div>
          </div>

          {(store.description || store.address || hasMinOrder) && (
            <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-4 text-sm text-slate-600">
              {store.description && <p className="line-clamp-3">{store.description}</p>}
              {store.address && (
                <p className="flex items-start gap-1.5 text-slate-500">
                  <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
                  {store.address}
                </p>
              )}
              {hasMinOrder && <p className="text-slate-500">Minimum order {formatNaira(store.minOrder!)}</p>}
            </div>
          )}

          {!store.isOpen && (
            <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
              This place is closed right now. You can browse, and order once it reopens.
            </p>
          )}
        </div>
      </Container>
    </>
  );
}

function RestaurantMenu({ store, vendor }: { store: StorefrontDetail; vendor: VendorRef }) {
  const { data, isPending } = useQuery({
    queryKey: ["storefront-items", store.slug, {}],
    queryFn: ({ signal }) => catalogApi.storefrontItems(store.slug, {}, signal),
  });

  if (isPending) return <ItemsSkeleton />;
  const sections =
    data?.kind === "RESTAURANT"
      ? Object.entries(data.menu).filter(([, items]) => items.length > 0)
      : [];

  if (!sections.length) {
    return (
      <Container>
        <p className="py-16 text-center text-slate-500">This menu is being updated. Check back soon.</p>
      </Container>
    );
  }

  return (
    <>
      {/* Category jump bar, pinned under the site header. */}
      <nav
        aria-label="Menu categories"
        className="sticky top-16 z-30 mt-6 border-b border-slate-200 bg-white/95 backdrop-blur"
      >
        <Container>
          <ul className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto py-2.5">
            {sections.map(([category], index) => (
              <li key={category} className="shrink-0">
                <a
                  href={`#menu-${index}`}
                  className="block rounded-full px-4 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-ink"
                >
                  {category}
                </a>
              </li>
            ))}
          </ul>
        </Container>
      </nav>

      <Container>
        {sections.map(([category, items], index) => (
          <section key={category} id={`menu-${index}`} className="scroll-mt-32 pt-8">
            <h2 className="text-xl font-bold text-ink">{category}</h2>
            <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
              {items.map((item: MenuItem) => (
                <ItemCard
                  key={item.id}
                  layout="row"
                  item={menuItemToCartItem(item, vendor)}
                  href={links.dish(item.id)}
                  description={item.description}
                  available={item.isAvailable && store.isOpen}
                />
              ))}
            </div>
          </section>
        ))}
      </Container>
    </>
  );
}

const PAGE_SIZE = 24;

function StoreProducts({ store, vendor }: { store: StorefrontDetail; vendor: VendorRef }) {
  const [categoryId, setCategoryId] = useState<string | undefined>();
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search.trim());

  const { data: categories } = useQuery({
    queryKey: ["storefront-categories", store.slug],
    queryFn: ({ signal }) => catalogApi.storefrontCategories(store.slug, signal),
  });

  const products = useInfiniteQuery({
    queryKey: ["storefront-products", store.slug, categoryId, deferredSearch],
    queryFn: ({ pageParam, signal }) =>
      catalogApi.storefrontItems(
        store.slug,
        { page: pageParam, limit: PAGE_SIZE, categoryId, search: deferredSearch || undefined },
        signal,
      ),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.kind === "STORE" && last.pagination.page < last.pagination.totalPages
        ? last.pagination.page + 1
        : undefined,
  });

  const items = products.data?.pages.flatMap((page) => (page.kind === "STORE" ? page.products : [])) ?? [];

  return (
    <Container className="mt-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={`Search ${store.name}`}
            aria-label={`Search ${store.name}`}
            className="h-10 w-full rounded-full border border-slate-200 bg-white pl-10 pr-4 text-sm focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
          />
        </div>
        {categories && categories.categories.length > 0 && (
          <ul className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            {[{ id: undefined, name: "All" }, ...categories.categories].map((category) => (
              <li key={category.id ?? "all"} className="shrink-0">
                <button
                  type="button"
                  onClick={() => setCategoryId(category.id)}
                  aria-pressed={categoryId === category.id}
                  className={cn(
                    "rounded-full px-4 py-2 text-sm font-medium transition-colors",
                    categoryId === category.id
                      ? "bg-ink text-white"
                      : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50",
                  )}
                >
                  {category.name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {products.isPending ? (
        <ItemsSkeleton grid />
      ) : items.length === 0 ? (
        <p className="py-16 text-center text-slate-500">
          {deferredSearch ? `No products match “${deferredSearch}”.` : "No products here yet."}
        </p>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((product) => (
              <ItemCard
                key={product.id}
                item={storeProductToCartItem(product, vendor)}
                href={links.product(product.slug || product.id)}
                comparePrice={product.comparePrice}
                available={product.isAvailable && store.isOpen}
              />
            ))}
          </div>
          {products.hasNextPage && (
            <div className="mt-10 flex justify-center">
              <Button
                variant="secondary"
                onClick={() => void products.fetchNextPage()}
                loading={products.isFetchingNextPage}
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

function StoreSkeleton() {
  return (
    <div aria-busy="true">
      <Skeleton className="h-36 w-full rounded-none sm:h-60" />
      <Container>
        <div className="relative -mt-12 flex flex-col gap-3 rounded-3xl bg-white p-5 ring-1 ring-slate-200/70 sm:-mt-20 sm:flex-row sm:items-start sm:gap-5 sm:p-6">
          <Skeleton className="-mt-14 size-20 shrink-0 rounded-2xl ring-4 ring-white sm:mt-0 sm:size-24" />
          <div className="flex-1 space-y-2.5 pt-1">
            <Skeleton className="h-7 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        </div>
        <ItemsSkeleton />
      </Container>
    </div>
  );
}

function ItemsSkeleton({ grid = false }: { grid?: boolean }) {
  return (
    <div
      aria-busy="true"
      className={cn("mt-8 grid gap-4", grid ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4" : "lg:grid-cols-2")}
    >
      {Array.from({ length: grid ? 8 : 6 }, (_, i) =>
        grid ? (
          <div key={i}>
            <Skeleton className="aspect-[4/3] w-full rounded-2xl" />
            <Skeleton className="mt-3 h-4 w-3/4" />
          </div>
        ) : (
          <Skeleton key={i} className="h-32 w-full rounded-2xl" />
        ),
      )}
    </div>
  );
}
