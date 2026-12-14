"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Clock, Flame, Leaf, WheatOff } from "lucide-react";
import { ApiError } from "@/lib/api/client";
import { catalogApi } from "@/lib/api/catalog";
import { dishToCartItem, menuItemToCartItem } from "@/lib/cart/item-input";
import { formatNaira } from "@/lib/format";
import { links, routes } from "@/lib/site";
import { BackButton } from "@/components/ui/BackButton";
import { Container } from "@/components/ui/Container";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { Skeleton } from "@/components/ui/Skeleton";
import { AddToCartBar } from "./AddToCartBar";
import { ItemCard } from "./ItemCard";
import { NotFoundState } from "./NotFoundState";
import { Rail } from "./Rail";
import { ShareButton } from "./ShareButton";

export function DishDetailView() {
  const id = useSearchParams().get("id") ?? "";

  const { data: dish, error, isPending } = useQuery({
    queryKey: ["dish", id],
    queryFn: ({ signal }) => catalogApi.dish(id, signal),
    enabled: Boolean(id),
  });

  const storeSlug = dish?.store?.slug;
  const { data: menu } = useQuery({
    queryKey: ["storefront-items", storeSlug, {}],
    queryFn: ({ signal }) => catalogApi.storefrontItems(storeSlug!, {}, signal),
    enabled: Boolean(storeSlug),
  });

  if (!id || (error instanceof ApiError && [400, 404].includes(error.status))) {
    return (
      <NotFoundState
        title="This dish isn't available"
        description="It may have been removed from the menu. Find something else you'll love nearby."
      />
    );
  }
  if (isPending || !dish) return <DetailSkeleton />;

  const store = dish.store;
  const disabledReason = !dish.isAvailable
    ? "Currently unavailable"
    : store && !store.isOpen
      ? "Restaurant is closed"
      : null;

  const moreFromStore =
    menu?.kind === "RESTAURANT" && store
      ? Object.values(menu.menu)
          .flat()
          .filter((item) => item.id !== dish.id && item.isAvailable)
          .slice(0, 8)
      : [];

  const tags = [
    dish.isVegetarian && { icon: Leaf, label: "Vegetarian" },
    dish.isVegan && { icon: Leaf, label: "Vegan" },
    dish.isGlutenFree && { icon: WheatOff, label: "Gluten free" },
    dish.spicyLevel > 0 && { icon: Flame, label: dish.spicyLevel >= 3 ? "Very spicy" : "Spicy" },
    dish.prepTime && { icon: Clock, label: `${dish.prepTime} min` },
  ].filter(Boolean) as { icon: typeof Leaf; label: string }[];

  return (
    <div className="pb-36 md:pb-16">
      <title>{`${dish.name}${store ? ` · ${store.name}` : ""} · Asoose`}</title>
      <Container className="pt-4 sm:pt-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-12">
          <div className="relative -mx-4 sm:mx-0">
            <RemoteImage
              src={dish.image}
              alt={dish.name}
              eager
              className="aspect-square w-full sm:rounded-3xl md:aspect-[4/3.5]"
            />
            <BackButton
              variant="overlay"
              label={store ? `Back to ${store.name}` : "Back"}
              fallbackHref={store?.slug ? links.vendor(store.slug) : routes.shop}
              className="absolute left-4 top-4"
            />
            <ShareButton title={dish.name} className="absolute right-4 top-4" />
          </div>

          <div className="flex flex-col md:py-2">
            <p className="text-sm font-medium text-brand-600">{dish.category}</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">{dish.name}</h1>
            <p className="mt-3 text-2xl font-bold text-ink">{formatNaira(dish.price)}</p>

            {tags.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-2">
                {tags.map(({ icon: Icon, label }) => (
                  <li
                    key={label}
                    className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700"
                  >
                    <Icon className="size-3.5" aria-hidden />
                    {label}
                  </li>
                ))}
              </ul>
            )}

            {dish.description && (
              <p className="mt-5 leading-relaxed text-slate-600">{dish.description}</p>
            )}

            {store && (
              <Link
                href={links.vendor(store.slug)}
                className="mt-6 flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm shadow-ink/5 ring-1 ring-slate-200/70 transition-colors hover:bg-slate-50"
              >
                <RemoteImage src={store.logo} alt="" className="size-12 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-ink">{store.name}</p>
                  <p className={store.isOpen ? "text-sm text-emerald-600" : "text-sm text-slate-500"}>
                    {store.isOpen ? "Open now" : "Closed now"} · See full menu
                  </p>
                </div>
                <ChevronRight className="size-5 text-slate-400" aria-hidden />
              </Link>
            )}

            <div className="mt-8">
              <AddToCartBar item={dishToCartItem(dish)} disabledReason={disabledReason} />
            </div>
          </div>
        </div>

        {store && moreFromStore.length > 0 && (
          <div className="mt-8 md:mt-12">
            <Rail title={`More from ${store.name}`}>
              {moreFromStore.map((item) => (
                <ItemCard
                  key={item.id}
                  item={menuItemToCartItem(item, store)}
                  href={links.dish(item.id)}
                  subtitle={item.category}
                  available={store.isOpen}
                />
              ))}
            </Rail>
          </div>
        )}
      </Container>
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <Container className="pt-4 sm:pt-8" aria-busy="true">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-12">
        <Skeleton className="aspect-square w-full rounded-3xl md:aspect-[4/3.5]" />
        <div className="space-y-4 md:py-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-9 w-3/4" />
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      </div>
    </Container>
  );
}
