import { Suspense } from "react";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { MobileCartBar } from "@/components/cart/MobileCartBar";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      {/* The header reads search params, which need a Suspense boundary in a static export. */}
      <Suspense fallback={<div className="h-16 border-b border-slate-200/70 bg-white" />}>
        <SiteHeader />
      </Suspense>
      <main className="flex flex-1 flex-col">{children}</main>
      <SiteFooter />
      <CartDrawer />
      <MobileCartBar />
    </>
  );
}
