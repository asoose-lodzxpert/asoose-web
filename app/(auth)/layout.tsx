import Link from "next/link";
import { ArrowLeft, Car, Package, UtensilsCrossed, Wallet } from "lucide-react";
import { Logo } from "@/components/shared/Logo";

const highlights = [
  { icon: UtensilsCrossed, text: "Order from restaurants, supermarkets and pharmacies" },
  { icon: Car, text: "Book rides with upfront fares" },
  { icon: Package, text: "Send parcels and track them live" },
  { icon: Wallet, text: "Pay for everything from one wallet" },
];

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      {/* Form column */}
      <div className="flex flex-col px-4 py-6 sm:px-8">
        <div className="flex items-center justify-between">
          <Logo />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-ink"
          >
            <ArrowLeft className="size-4" />
            Back to home
          </Link>
        </div>

        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">
          {children}
        </main>
      </div>

      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-brand-600 via-brand-500 to-brand-800 lg:block">
        <div className="bg-grid absolute inset-0 opacity-25 invert" />
        <div className="absolute -right-24 -top-24 size-96 rounded-full bg-accent-500/25 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 size-[28rem] rounded-full bg-white/10 blur-3xl" />

        <div className="relative flex h-full flex-col justify-center px-14 py-16 xl:px-20">
          <h2 className="max-w-md text-4xl font-bold leading-tight tracking-tight text-white">
            Everything you need, one tap away.
          </h2>
          <p className="mt-4 max-w-md text-lg text-white/75">
            One account for food, rides, parcels, stays and payments.
          </p>

          <ul className="mt-12 max-w-md space-y-4">
            {highlights.map(({ icon: Icon, text }) => (
              <li
                key={text}
                className="flex items-center gap-4 rounded-2xl bg-white/10 p-4 text-white ring-1 ring-white/15 backdrop-blur"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/15">
                  <Icon className="size-5" />
                </span>
                <span className="text-[15px] font-medium">{text}</span>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
