import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface RailProps {
  title: string;
  subtitle?: string;
  seeAllHref?: string;
  children: React.ReactNode;
  /** Card width per breakpoint; the row scrolls sideways with snap points. */
  itemClassName?: string;
}

/** Section heading plus a horizontally scrolling row of cards. */
export function Rail({
  title,
  subtitle,
  seeAllHref,
  children,
  itemClassName = "w-[68%] sm:w-[40%] lg:w-[23%]",
}: RailProps) {
  return (
    <section className="py-6 sm:py-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">{title}</h2>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        </div>
        {seeAllHref && (
          <Link
            href={seeAllHref}
            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
          >
            See all <ArrowRight className="size-4" />
          </Link>
        )}
      </div>
      <ul
        className={cn(
          "no-scrollbar -mx-4 mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:-mx-8 lg:scroll-px-8 lg:px-8",
          "[&>li]:shrink-0 [&>li]:snap-start",
        )}
      >
        {Array.isArray(children)
          ? children.map((child, index) => (
              <li key={index} className={itemClassName}>
                {child}
              </li>
            ))
          : <li className={itemClassName}>{children}</li>}
      </ul>
    </section>
  );
}
