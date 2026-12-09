"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Image from the catalog (S3, Cloudinary, Google…). A plain <img>: the static
 * export can't optimise remote images, and hosts are arbitrary. Shows a
 * soft branded placeholder when there's no image or it fails to load.
 */
export function RemoteImage({
  src,
  alt,
  className,
  eager = false,
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  /** Load immediately, for above-the-fold images. */
  eager?: boolean;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) {
    return (
      <div
        role={alt ? "img" : undefined}
        aria-label={alt || undefined}
        className={cn(
          "grid place-items-center bg-gradient-to-br from-brand-50 via-white to-accent-50",
          className,
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="" className="size-1/4 max-h-12 max-w-12 opacity-25 grayscale" />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
      className={cn("bg-slate-100 object-cover", className)}
    />
  );
}
