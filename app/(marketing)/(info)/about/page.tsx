import type { Metadata } from "next";
import { BedDouble, Car, Package, ShieldCheck, ShoppingBasket, UtensilsCrossed, Wallet } from "lucide-react";
import { InfoHeader } from "@/components/info/InfoPage";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { routes, siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "About us",
  description: "Asoose brings food, shopping, rides, deliveries and stays together in one app with one wallet.",
};

const services = [
  { icon: UtensilsCrossed, title: "Food", text: "Order from local restaurants and kitchens." },
  { icon: ShoppingBasket, title: "Shopping", text: "Groceries, pharmacy and more from stores near you." },
  { icon: Car, title: "Rides", text: "Get a car across town, now or scheduled." },
  { icon: Package, title: "Parcels", text: "A rider picks up and drops off for you." },
  { icon: BedDouble, title: "Stays", text: "Book hotels and apartments." },
  { icon: Wallet, title: "One wallet", text: "Top up once and pay for every service." },
];

export default function AboutPage() {
  return (
    <>
      <InfoHeader
        eyebrow="About us"
        title="Everyday essentials, in one place"
        intro={siteConfig.description}
      />
      <Container className="max-w-4xl space-y-14 py-12 sm:py-16">
        <section className="space-y-4 text-lg leading-relaxed text-slate-600">
          <p>
            The things you need every day — a meal, your groceries, a ride, a package across town, a place to stay —
            shouldn&apos;t need a different app for each one. That&apos;s the idea behind Asoose.
          </p>
          <p>
            We connect customers with local vendors, restaurants and independent riders and drivers, and we handle the
            payments, tracking and support in between, so every order is easy to follow from start to finish.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink">What you can do with Asoose</h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {services.map(({ icon: Icon, title, text }) => (
              <li key={title} className="rounded-2xl bg-slate-50 p-5 ring-1 ring-slate-200/70">
                <span className="grid size-10 place-items-center rounded-xl bg-brand-500 text-white">
                  <Icon className="size-5" aria-hidden />
                </span>
                <p className="mt-3 font-semibold text-ink">{title}</p>
                <p className="mt-1 text-sm text-slate-600">{text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex gap-4 rounded-3xl bg-ink p-6 text-white sm:p-8">
          <ShieldCheck className="size-8 shrink-0 text-brand-300" aria-hidden />
          <div>
            <h2 className="text-xl font-bold">Built on trust</h2>
            <p className="mt-2 text-white/75">
              Every vendor, rider and driver is reviewed before they can start. Payments are processed securely, and our
              support team reviews every dispute.
            </p>
          </div>
        </section>

        <section className="flex flex-col gap-3 sm:flex-row">
          <ButtonLink href={routes.shop}>Start ordering</ButtonLink>
          <ButtonLink href={routes.contact} variant="secondary">
            Contact us
          </ButtonLink>
        </section>

        <p className="text-sm text-slate-500">
          {siteConfig.legalName} · {siteConfig.address}
        </p>
      </Container>
    </>
  );
}
