"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Hotel, MapPinOff, Pill, ShoppingBasket, Store, UtensilsCrossed, Wine } from "lucide-react";
import { catalogApi, type StoreType } from "@/lib/api/catalog";
import { dishToCartItem, productToCartItem } from "@/lib/cart/item-input";
import { useLocation } from "@/lib/location/location-provider";
import { links } from "@/lib/site";
import { Container } from "@/components/ui/Container";
import { Skeleton } from "@/components/ui/Skeleton";
import { SERVICES } from "@/components/layout/ServicesMenu";
import { ItemCard } from "@/components/shop/ItemCard";
import { Rail } from "@/components/shop/Rail";
import { SearchBox } from "@/components/shop/SearchBox";
import { StorefrontCard } from "@/components/shop/StorefrontCard";
import { CityPicker } from "@/components/layout/CityPicker";

const storeTypeIcon = (type: StoreType) => {
  const code = type.code.toUpperCase();
  if (type.isRestaurant || code.includes("RESTAURANT")) return UtensilsCrossed;
  if (code.includes("PHARM")) return Pill;
  if (code.includes("GROCER") || code.includes("SUPERMARKET")) return ShoppingBasket;
  if (code.includes("WINE") || code.includes("LIQUOR") || code.includes("DRINK")) return Wine;
  if (code.includes("HOTEL")) return Hotel;
  return Store;
};

export function HomeFeed() {
  const location = useLocation();
  const city = location.selectedCity?.name ?? location.detectedCity?.name;

  const { data: feed, isPending, isError, refetch } = useQuery({
    queryKey: ["home", location.params],
    queryFn: ({ signal }) => catalogApi.home(location.params!, signal),
    enabled: location.params !== null,
  });

  const isEmpty =
    feed &&
    !feed.featuredDishes.length &&
    !feed.featuredProducts.length &&
    !feed.featuredStorefronts.length &&
    !feed.topRatedStorefronts.length;

  return (
    <>
      <section className="bg-gradient-to-b from-brand-50 to-canvas">
        <Container className="py-8 sm:py-12">
          <h1 className="max-w-2xl text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            What are you craving{city ? <span className="text-brand-600"> in {city}</span> : null}?
          </h1>
          <p className="mt-2 text-slate-600">
            Order from restaurants, supermarkets and pharmacies near you — delivered fast.
          </p>
          <SearchBox size="lg" className="mt-6 max-w-2xl" />

          {feed && feed.storeTypes.length > 0 && (
            <ul className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 py-1.5 [mask-image:linear-gradient(to_right,black_85%,transparent)] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:[mask-image:none]">
              {feed.storeTypes.map((type) => {
                const Icon = storeTypeIcon(type);
                return (
                  <li key={type.id} className="shrink-0">
                    <Link
                      href={links.vendors(type.code)}
                      className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-slate-200 transition-colors hover:text-brand-700 hover:ring-brand-300"
                    >
                      <Icon className="size-4 text-brand-500" aria-hidden />
                      {type.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}

          <ul className="mt-6 grid gap-3 sm:grid-cols-3">
            {SERVICES.map(({ href, icon: Icon, title, text }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="group flex h-full items-center gap-4 rounded-2xl bg-white p-4 shadow-sm shadow-ink/5 ring-1 ring-slate-200/70 transition-shadow hover:shadow-lg hover:shadow-ink/5"
                >
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-500 text-white">
                    <Icon className="size-6" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink">{title}</span>
                    <span className="block text-sm text-slate-500">{text}</span>
                  </span>
                  <ArrowRight
                    className="size-5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600"
                    aria-hidden
                  />
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <Container className="pb-12">
        {!location.serviceAvailable && (
          <OutOfArea />
        )}

        {isPending && <FeedSkeleton />}

        {isError && (
          <div className="py-16 text-center">
            <p className="font-semibold text-ink">We couldn&apos;t load what&apos;s near you.</p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="mt-3 text-sm font-semibold text-brand-600 hover:text-brand-700"
            >
              Try again
            </button>
          </div>
        )}

        {isEmpty && location.serviceAvailable && (
          <div className="py-16 text-center">
            <p className="text-lg font-semibold text-ink">Nothing to order here just yet</p>
            <p className="mt-1 text-slate-500">Try another city — we&apos;re adding vendors every week.</p>
            <div className="mt-4 flex justify-center">
              <CityPicker />
            </div>
          </div>
        )}

        {feed && (
          <>
            {feed.featuredDishes.length > 0 && (
              <Rail title="Featured dishes" subtitle="Handpicked favourites from local kitchens">
                {feed.featuredDishes.map((dish) => (
                  <ItemCard
                    key={dish.id}
                    item={dishToCartItem(dish)}
                    href={links.dish(dish.id)}
                    subtitle={dish.store?.name}
                  />
                ))}
              </Rail>
            )}

            {feed.featuredStorefronts.length > 0 && (
              <Rail title="Featured places" seeAllHref={links.vendors()} itemClassName="w-[80%] sm:w-[45%] lg:w-[31%]">
                {feed.featuredStorefronts.map((store) => (
                  <StorefrontCard key={store.id} store={store} />
                ))}
              </Rail>
            )}

            {feed.featuredProducts.length > 0 && (
              <Rail title="Featured products" subtitle="Groceries, drinks and essentials">
                {feed.featuredProducts.map((product) => (
                  <ItemCard
                    key={product.id}
                    item={productToCartItem(product)}
                    href={links.product(product.slug || product.id)}
                    subtitle={product.store?.name}
                    comparePrice={product.comparePrice}
                  />
                ))}
              </Rail>
            )}

            {feed.openNow.length > 0 && (
              <Rail title="Open now" seeAllHref={links.vendors()} itemClassName="w-[80%] sm:w-[45%] lg:w-[31%]">
                {feed.openNow.map((store) => (
                  <StorefrontCard key={store.id} store={store} />
                ))}
              </Rail>
            )}

            {feed.newStorefronts.length > 0 && (
              <Rail title="New on Asoose" itemClassName="w-[80%] sm:w-[45%] lg:w-[31%]">
                {feed.newStorefronts.map((store) => (
                  <StorefrontCard key={store.id} store={store} />
                ))}
              </Rail>
            )}
          </>
        )}
      </Container>
    </>
  );
}

function OutOfArea() {
  return (
    <div className="mt-8 flex flex-col items-start gap-4 rounded-2xl bg-accent-50 p-5 ring-1 ring-accent-100 sm:flex-row sm:items-center">
      <MapPinOff className="size-6 shrink-0 text-accent-600" aria-hidden />
      <div className="flex-1">
        <p className="font-semibold text-ink">We&apos;re not delivering to your area yet</p>
        <p className="text-sm text-slate-600">Pick a city we serve to see what&apos;s available there.</p>
      </div>
      <CityPicker />
    </div>
  );
}

function FeedSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="space-y-10 py-8">
      {[0, 1].map((row) => (
        <div key={row}>
          <Skeleton className="h-7 w-48" />
          <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className={i > 1 ? "hidden lg:block" : undefined}>
                <Skeleton className="aspect-[4/3] w-full rounded-2xl" />
                <Skeleton className="mt-3 h-4 w-3/4" />
                <Skeleton className="mt-2 h-4 w-1/3" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
