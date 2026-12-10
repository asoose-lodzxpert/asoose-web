"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, BedDouble, Car, ChevronRight, LogOut, Package, Receipt, Send, Wallet } from "lucide-react";
import { walletApi } from "@/lib/api/addresses";
import { usersApi } from "@/lib/api/users";
import { useAuth } from "@/lib/auth/auth-provider";
import { formatNaira } from "@/lib/format";
import { routes } from "@/lib/site";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Skeleton } from "@/components/ui/Skeleton";
import { ChangePassword } from "./ChangePassword";
import { ProfileDetails } from "./ProfileDetails";
import { SavedAddresses } from "./SavedAddresses";

/** Rendered inside <RequireAuth>, so `user` is set. */
export function AccountOverview() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const [signingOut, startSignOut] = useTransition();

  const profile = useQuery({
    queryKey: ["me"],
    queryFn: ({ signal }) => usersApi.me(signal),
  });
  const wallet = useQuery({
    queryKey: ["wallet"],
    queryFn: ({ signal }) => walletApi.get(signal),
  });

  if (!user) return null;

  const initials = `${user.firstName.at(0) ?? ""}${user.lastName.at(0) ?? ""}`.toUpperCase();

  function handleSignOut() {
    startSignOut(async () => {
      await signOut();
      router.replace(routes.home);
    });
  }

  return (
    <Container className="pb-24 pt-8 sm:pt-12">
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Who you are */}
        <header className="flex items-center gap-4">
          {user.avatar ? (
            // Avatars come from arbitrary hosts (Google, S3) and images are unoptimised in a static export.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.avatar}
              alt=""
              className="size-16 shrink-0 rounded-full object-cover ring-4 ring-white sm:size-20"
              referrerPolicy="no-referrer"
            />
          ) : (
            <span className="grid size-16 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-xl font-bold text-white ring-4 ring-white sm:size-20 sm:text-2xl">
              {initials || "A"}
            </span>
          )}
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {user.firstName} {user.lastName}
            </h1>
            <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-sm text-slate-500">
              <span className="truncate">{user.email}</span>
              {user.emailVerified && (
                <BadgeCheck className="size-4 shrink-0 text-emerald-600" aria-label="Verified email" />
              )}
            </p>
          </div>
        </header>

        {!user.emailVerified && (
          <Alert tone="info">
            Please verify your email address to secure your account.{" "}
            <Link href={routes.verifyEmail} className="font-semibold underline underline-offset-2">
              Verify now
            </Link>
          </Alert>
        )}

        {/* Quick links */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <QuickLink href={routes.orders} icon={<Receipt className="size-5" aria-hidden />} title="My orders" text="Food & shopping" />
          <QuickLink href={routes.deliveries} icon={<Package className="size-5" aria-hidden />} title="My deliveries" text="Packages you sent" />
          <QuickLink href={routes.rides} icon={<Car className="size-5" aria-hidden />} title="My rides" text="Trips you booked" />
          <QuickLink href={routes.stayBookings} icon={<BedDouble className="size-5" aria-hidden />} title="My stays" text="Hotel & apartment bookings" />
          <QuickLink href={routes.send} icon={<Send className="size-5" aria-hidden />} title="Send a package" text="Book a rider" />
          <div className="flex flex-col gap-3 rounded-2xl bg-ink p-4 text-white">
            <span className="grid size-10 place-items-center rounded-full bg-white/10">
              <Wallet className="size-5" aria-hidden />
            </span>
            <span>
              <span className="block text-sm text-white/70">Wallet balance</span>
              {wallet.isPending ? (
                <Skeleton className="mt-1 h-6 w-20 bg-white/20" />
              ) : (
                <span className="block text-lg font-bold">
                  {wallet.data ? formatNaira(wallet.data.availableBalance) : "—"}
                </span>
              )}
            </span>
          </div>
        </div>

        <ProfileDetails user={user} />

        <SavedAddresses />

        {profile.data?.authProvider === "LOCAL" && <ChangePassword email={user.email} />}

        <Button variant="secondary" onClick={handleSignOut} loading={signingOut}>
          {!signingOut && <LogOut className="size-4" aria-hidden />}
          Sign out
        </Button>
      </div>
    </Container>
  );
}

function QuickLink({
  href,
  icon,
  title,
  text,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  text: string;
}) {
  return (
    <Link
      href={href}
      className="group flex flex-col gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200/80 transition-shadow hover:shadow-lg hover:shadow-ink/5"
    >
      <span className="flex items-center justify-between">
        <span className="grid size-10 place-items-center rounded-full bg-brand-50 text-brand-600">{icon}</span>
        <ChevronRight className="size-4 text-slate-300 transition-colors group-hover:text-brand-500" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block font-semibold text-ink">{title}</span>
        <span className="block truncate text-sm text-slate-500">{text}</span>
      </span>
    </Link>
  );
}
