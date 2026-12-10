import Link from "next/link";
import { Star } from "lucide-react";
import type { StorefrontCard as Storefront } from "@/lib/api/catalog";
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

/** The store's rating, or "New" before it has any. */
export function StoreMeta({ store, className }: { store: Pick<Storefront, "rating">; className?: string }) {
  return (
    <p className={cn("flex items-center gap-1 text-sm text-slate-500", className)}>
      <Star className="size-3.5 fill-accent-400 text-accent-400" aria-hidden />
      {store.rating > 0 ? store.rating.toFixed(1) : "New"}
    </p>
  );
}
