import Link from "next/link";
import type { CartItemInput } from "@/lib/cart/guest-cart";
import { formatNaira } from "@/lib/format";
import { cn } from "@/lib/utils";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { QuickAdd } from "./QuickAdd";

interface ItemCardProps {
  item: CartItemInput;
  href: string;
  /** Shown under the name, e.g. the vendor or the menu category. */
  subtitle?: string | null;
  comparePrice?: number | null;
  description?: string | null;
  available?: boolean;
  layout?: "tile" | "row";
  className?: string;
}

/**
 * Dish or product card. The image and title link to the detail page; the
 * add button sits outside the link so it never triggers navigation.
 */
export function ItemCard({
  item,
  href,
  subtitle,
  comparePrice,
  description,
  available = true,
  layout = "tile",
  className,
}: ItemCardProps) {
  const price = (
    <p className="flex items-baseline gap-2">
      <span className="font-bold text-ink">{formatNaira(item.price)}</span>
      {comparePrice != null && comparePrice > item.price && (
        <span className="text-sm text-slate-400 line-through">{formatNaira(comparePrice)}</span>
      )}
    </p>
  );

  if (layout === "row") {
    return (
      <article
        className={cn(
          "group relative flex gap-4 rounded-2xl bg-white p-3 shadow-sm shadow-ink/5 ring-1 ring-slate-200/70 transition-shadow hover:shadow-lg hover:shadow-ink/10",
          !available && "opacity-60",
          className,
        )}
      >
        <div className="min-w-0 flex-1 py-1 pl-1">
          <h3 className="font-semibold text-ink">
            <Link href={href} className="after:absolute after:inset-0 after:rounded-2xl">
              {item.name}
            </Link>
          </h3>
          {description && <p className="mt-1 line-clamp-2 text-sm text-slate-500">{description}</p>}
          <div className="mt-2">{price}</div>
          {!available && <p className="mt-1 text-xs font-medium text-red-600">Currently unavailable</p>}
        </div>
        <div className="relative shrink-0">
          <RemoteImage src={item.image} alt="" className="size-24 rounded-xl sm:size-28" />
          <div className="absolute -bottom-2 left-1/2 z-10 -translate-x-1/2">
            <QuickAdd item={item} disabled={!available} />
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      className={cn(
        "group relative flex flex-col rounded-2xl bg-white p-2 shadow-sm shadow-ink/5 ring-1 ring-slate-200/70 transition-shadow hover:shadow-lg hover:shadow-ink/10",
        !available && "opacity-60",
        className,
      )}
    >
      <div className="relative overflow-hidden rounded-xl">
        <RemoteImage
          src={item.image}
          alt=""
          className="aspect-[4/3] w-full transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute bottom-2.5 right-2.5 z-10">
          <QuickAdd item={item} disabled={!available} />
        </div>
      </div>
      <div className="min-w-0 px-1.5 pb-1.5 pt-3">
        <h3 className="truncate font-semibold text-ink">
          <Link href={href} className="after:absolute after:inset-0 after:rounded-2xl">
            {item.name}
          </Link>
        </h3>
        {subtitle && <p className="mt-0.5 truncate text-sm text-slate-500">{subtitle}</p>}
        <div className="mt-1">{price}</div>
      </div>
    </article>
  );
}
