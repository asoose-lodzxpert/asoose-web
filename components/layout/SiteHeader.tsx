"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Package, Search, ShoppingBag, UserRound } from "lucide-react";
import { useAuth } from "@/lib/auth/auth-provider";
import { useCart } from "@/lib/cart/cart-provider";
import { routes } from "@/lib/site";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Logo } from "@/components/shared/Logo";
import { SearchBox } from "@/components/shop/SearchBox";
import { CityPicker } from "./CityPicker";

export function SiteHeader() {
  const { status } = useAuth();
  const cart = useCart();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const signedIn = status === "authenticated";
  const onSearchPage = pathname.startsWith("/search");

  if (pathname === routes.home) return <LandingHeader signedIn={signedIn} />;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/90 backdrop-blur-xl">
      <Container className="flex h-16 items-center gap-2 sm:gap-4">
        <Logo href={routes.shop} wordmarkClassName="hidden sm:inline" />
        <CityPicker className="min-w-0" />

        <SearchBox
          className="mx-auto hidden w-full max-w-md md:block"
          defaultValue={onSearchPage ? (searchParams.get("q") ?? "") : ""}
        />

        <div className="ml-auto flex items-center gap-1 sm:gap-2 md:ml-0">
          {!onSearchPage && (
            <Link
              href="/search/"
              className="grid size-10 place-items-center rounded-full text-slate-700 hover:bg-slate-100 md:hidden"
              aria-label="Search"
            >
              <Search className="size-5" />
            </Link>
          )}

          <Link
            href={routes.send}
            className="inline-flex h-10 items-center gap-2 rounded-full px-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 lg:px-3"
            aria-label="Send a package"
          >
            <Package className="size-5" aria-hidden />
            <span className="hidden lg:inline">Send a package</span>
          </Link>

          <button
            type="button"
            onClick={() => cart.setDrawerOpen(true)}
            className="relative grid size-10 place-items-center rounded-full text-slate-700 hover:bg-slate-100"
            aria-label={`Cart, ${cart.itemCount} item${cart.itemCount === 1 ? "" : "s"}`}
          >
            <ShoppingBag className="size-5" />
            {cart.itemCount > 0 && (
              <span className="absolute right-0.5 top-0.5 grid min-w-[1.125rem] place-items-center rounded-full bg-brand-500 px-1 text-[10px] font-bold leading-[1.125rem] text-white">
                {cart.itemCount}
              </span>
            )}
          </button>

          {signedIn ? (
            <Link
              href={routes.account}
              className="grid size-10 place-items-center rounded-full text-slate-700 hover:bg-slate-100"
              aria-label="My account"
            >
              <UserRound className="size-5" />
            </Link>
          ) : (
            <>
              <ButtonLink href={routes.login} variant="ghost" size="sm" className="hidden sm:inline-flex">
                Log in
              </ButtonLink>
              <ButtonLink href={routes.signup} size="sm" className="hidden sm:inline-flex">
                Sign up
              </ButtonLink>
              <Link
                href={routes.login}
                className="grid size-10 place-items-center rounded-full text-slate-700 hover:bg-slate-100 sm:hidden"
                aria-label="Log in"
              >
                <UserRound className="size-5" />
              </Link>
            </>
          )}
        </div>
      </Container>
    </header>
  );
}

const landingNav = [
  { href: "#services", label: "Services" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#partners", label: "Partners" },
  { href: "#faq", label: "FAQ" },
];

/** The landing page tells the Asoose story; its header points to sections and to ordering. */
function LandingHeader({ signedIn }: { signedIn: boolean }) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/90 backdrop-blur-xl">
      <Container className="flex h-16 items-center gap-4">
        <Logo />
        <nav aria-label="Sections" className="mx-auto hidden md:block">
          <ul className="flex items-center gap-8">
            {landingNav.map((link) => (
              <li key={link.href}>
                <a href={link.href} className="text-sm font-medium text-slate-600 transition-colors hover:text-ink">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          {signedIn ? (
            <Link
              href={routes.account}
              className="grid size-10 place-items-center rounded-full text-slate-700 hover:bg-slate-100"
              aria-label="My account"
            >
              <UserRound className="size-5" />
            </Link>
          ) : (
            <ButtonLink href={routes.login} variant="ghost" size="sm" className="hidden sm:inline-flex">
              Log in
            </ButtonLink>
          )}
          <ButtonLink href={routes.shop} size="sm">
            Order online
          </ButtonLink>
        </div>
      </Container>
    </header>
  );
}
