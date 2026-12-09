import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({
  light = false,
  wordmarkClassName,
  href = "/",
}: {
  light?: boolean;
  /** e.g. hide the wordmark on narrow screens where the header is crowded. */
  wordmarkClassName?: string;
  href?: string;
}) {
  return (
    <Link href={href} className="flex shrink-0 items-center gap-2" aria-label="Asoose home">
      <Image src="/logo.png" alt="" width={36} height={36} className="size-9" />
      <span
        className={cn("text-xl font-bold tracking-tight", light ? "text-white" : "text-ink", wordmarkClassName)}
      >
        asoose
      </span>
    </Link>
  );
}
