import Link from "next/link";
import { Bike, Clock, Star } from "lucide-react";
import type { StorefrontCard as Storefront } from "@/lib/api/catalog";
import { formatNaira } from "@/lib/format";
import { links } from "@/lib/site";
import { cn } from "@/lib/utils";
import { RemoteImage } from "@/components/ui/RemoteImage";

export function StorefrontCard({ store, className }: { store: Storefront; className?: string }) {
  return (
    <Link
      href={links.vendor(store.slug)}
      className={cn(
        "group block min-w-0 rounded-2xl bg-white p-2 shadow-sm shadow-ink/5 ring-1 ring-slate-200/70 transition-shadow hover:shadow-lg hover:shadow-ink/10",
        className,
      )}
    >
      <div className="relative overflow-hidden rounded-xl">
        <RemoteImage
          src={store.banner ?? store.logo}
          alt=""
          className="aspect-[16/9] w-full transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {!store.isOpen && (
          <div className="absolute inset-0 grid place-items-center bg-ink/50 text-sm font-semibold text-white">
            Closed now
          </div>
        )}
        {store.logo && (
          <RemoteImage
            src={store.logo}
            alt=""
            className="absolute bottom-2.5 left-2.5 size-11 rounded-xl ring-2 ring-white"
          />
        )}
      </div>
      <div className="px-1.5 pb-1.5 pt-3">
        <h3 className="truncate font-semibold text-ink">{store.name}</h3>
        <StoreMeta store={store} className="mt-1" />
      </div>
    </Link>
  );
}

/** Rating · prep time · delivery fee, skipping whatever the vendor hasn't set. */
export function StoreMeta({
  store,
  className,
  showDelivery = true,
}: {
  store: Pick<Storefront, "rating" | "preparationTime" | "deliveryFee">;
  className?: string;
  /** Delivery time and fee; the vendor page leaves them out. */
  showDelivery?: boolean;
}) {
  return (
    <p className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500", className)}>
      <span className="inline-flex items-center gap-1">
        <Star className="size-3.5 fill-accent-400 text-accent-400" aria-hidden />
        {store.rating > 0 ? store.rating.toFixed(1) : "New"}
      </span>
      {showDelivery && store.preparationTime != null && store.preparationTime > 0 && (
        <span className="inline-flex items-center gap-1">
          <Clock className="size-3.5" aria-hidden />
          {store.preparationTime}–{store.preparationTime + 15} min
        </span>
      )}
      {showDelivery && store.deliveryFee != null && (
        <span className="inline-flex items-center gap-1">
          <Bike className="size-3.5" aria-hidden />
          {store.deliveryFee > 0 ? formatNaira(store.deliveryFee) : "Free delivery"}
        </span>
      )}
    </p>
  );
}
