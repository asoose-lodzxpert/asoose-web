"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Star } from "lucide-react";
import { ApiError } from "@/lib/api/client";
import { catalogApi, productPrice } from "@/lib/api/catalog";
import { productToCartItem, storeProductToCartItem } from "@/lib/cart/item-input";
import { formatNaira } from "@/lib/format";
import { links, routes } from "@/lib/site";
import { cn } from "@/lib/utils";
import { BackButton } from "@/components/ui/BackButton";
import { Container } from "@/components/ui/Container";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { AddToCartBar } from "./AddToCartBar";
import { DetailSkeleton } from "./DishDetailView";
import { ItemCard } from "./ItemCard";
import { NotFoundState } from "./NotFoundState";
import { Rail } from "./Rail";
import { ShareButton } from "./ShareButton";

export function ProductDetailView() {
  const id = useSearchParams().get("id") ?? "";
  const [activeImage, setActiveImage] = useState(0);

  const { data: product, error, isPending } = useQuery({
    queryKey: ["product", id],
    queryFn: ({ signal }) => catalogApi.product(id, signal),
    enabled: Boolean(id),
  });

  const storeSlug = product?.store?.slug;
  const { data: storeItems } = useQuery({
    queryKey: ["storefront-items", storeSlug, { limit: 9 }],
    queryFn: ({ signal }) => catalogApi.storefrontItems(storeSlug!, { limit: 9 }, signal),
    enabled: Boolean(storeSlug),
  });

  if (!id || (error instanceof ApiError && [400, 404].includes(error.status))) {
    return (
      <NotFoundState
        title="This product isn't available"
        description="It may be sold out or no longer listed. Find something similar nearby."
      />
    );
  }
  if (isPending || !product) return <DetailSkeleton />;

  const store = product.store;
  const images = product.images?.length ? product.images : [product.image];
  const price = productPrice(product);
  const outOfStock = !product.isAvailable || !product.isActive || (product.stock !== null && product.stock <= 0);
  const disabledReason = outOfStock ? "Out of stock" : !store.isOpen ? "Store is closed" : null;

  const moreFromStore =
    storeItems?.kind === "STORE"
      ? storeItems.products.filter((p) => p.id !== product.id && p.isAvailable).slice(0, 8)
      : [];

  return (
    <div className="pb-36 md:pb-16">
      <title>{`${product.name} · ${store.name} · Asoose`}</title>
      <Container className="pt-4 sm:pt-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-12">
          <div>
            <div className="relative -mx-4 sm:mx-0">
              <RemoteImage
                src={images[activeImage] ?? images[0]}
                alt={product.name}
                eager
                className="aspect-square w-full bg-white object-contain sm:rounded-3xl sm:ring-1 sm:ring-slate-200"
              />
              <BackButton
                variant="overlay"
                label={`Back to ${store.name}`}
                fallbackHref={store.slug ? links.vendor(store.slug) : routes.shop}
                className="absolute left-4 top-4"
              />
              <ShareButton title={product.name} className="absolute right-4 top-4" />
            </div>
            {images.length > 1 && (
              <ul className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
                {images.map((src, index) => (
                  <li key={`${src}-${index}`} className="shrink-0">
                    <button
                      type="button"
                      onClick={() => setActiveImage(index)}
                      aria-label={`Show image ${index + 1}`}
                      aria-pressed={index === activeImage}
                      className={cn(
                        "overflow-hidden rounded-xl ring-2 transition-all",
                        index === activeImage ? "ring-brand-500" : "ring-transparent opacity-70 hover:opacity-100",
                      )}
                    >
                      <RemoteImage src={src} alt="" className="size-16 bg-white object-contain" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-col md:py-2">
            {product.category && (
              <p className="text-sm font-medium text-brand-600">{product.category.name}</p>
            )}
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">{product.name}</h1>

            {product.totalReviews > 0 && (
              <p className="mt-2 inline-flex items-center gap-1 text-sm text-slate-600">
                <Star className="size-4 fill-accent-400 text-accent-400" aria-hidden />
                {product.rating.toFixed(1)} · {product.totalReviews} review
                {product.totalReviews === 1 ? "" : "s"}
              </p>
            )}

            <p className="mt-3 flex items-baseline gap-3">
              <span className="text-2xl font-bold text-ink">{formatNaira(price)}</span>
              {product.comparePrice != null && product.comparePrice > price && (
                <>
                  <span className="text-lg text-slate-400 line-through">
                    {formatNaira(product.comparePrice)}
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                    Save {Math.round((1 - price / product.comparePrice) * 100)}%
                  </span>
                </>
              )}
            </p>

            {!outOfStock && product.stock !== null && product.stock <= 5 && (
              <p className="mt-2 text-sm font-medium text-accent-600">Only {product.stock} left</p>
            )}

            {product.description && (
              <p className="mt-5 whitespace-pre-line leading-relaxed text-slate-600">
                {product.description}
              </p>
            )}

            <Link
              href={links.vendor(store.slug)}
              className="mt-6 flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm shadow-ink/5 ring-1 ring-slate-200/70 transition-colors hover:bg-slate-50"
            >
              <RemoteImage src={store.logo} alt="" className="size-12 shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-ink">{store.name}</p>
                <p className={store.isOpen ? "text-sm text-emerald-600" : "text-sm text-slate-500"}>
                  {store.isOpen ? "Open now" : "Closed now"} · Visit store
                </p>
              </div>
              <ChevronRight className="size-5 text-slate-400" aria-hidden />
            </Link>

            <div className="mt-8">
              <AddToCartBar item={productToCartItem(product)} disabledReason={disabledReason} />
            </div>
          </div>
        </div>

        {moreFromStore.length > 0 && (
          <div className="mt-8 md:mt-12">
            <Rail title={`More from ${store.name}`} seeAllHref={links.vendor(store.slug)}>
              {moreFromStore.map((item) => (
                <ItemCard
                  key={item.id}
                  item={storeProductToCartItem(item, store)}
                  href={links.product(item.slug || item.id)}
                  comparePrice={item.comparePrice}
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
