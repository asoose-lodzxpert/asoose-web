import type { Metadata } from "next";
import { Bike, Briefcase, Car, Hotel, Store } from "lucide-react";
import { InfoHeader, InfoLink } from "@/components/info/InfoPage";
import { Container } from "@/components/ui/Container";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Careers",
  description: "Work at Asoose, or earn with Asoose as a vendor, rider, driver or property owner.",
};

const partners = [
  { icon: Store, title: "Vendors", text: "Sell food or products to customers near you." },
  { icon: Bike, title: "Riders", text: "Deliver orders and packages on your own schedule." },
  { icon: Car, title: "Drivers", text: "Take ride requests across the city." },
  { icon: Hotel, title: "Property owners", text: "List your hotel or apartment for stays." },
];

export default function CareersPage() {
  const subject = encodeURIComponent("Careers at Asoose");
  return (
    <>
      <InfoHeader
        eyebrow="Careers"
        title="Build Asoose with us"
        intro="Join the team behind Asoose, or earn with Asoose as a vendor, rider, driver or property owner."
      />
      <Container className="max-w-4xl space-y-12 py-12 sm:py-16">
        <section className="flex gap-4 rounded-3xl bg-slate-50 p-6 ring-1 ring-slate-200/70 sm:p-8">
          <Briefcase className="size-7 shrink-0 text-brand-600" aria-hidden />
          <div className="space-y-2 text-slate-600">
            <h2 className="text-xl font-bold text-ink">Working at Asoose</h2>
            <p>
              We don&apos;t have open roles listed right now. If you&apos;d like to be considered when we do, send your CV
              and the kind of role you&apos;re interested in to{" "}
              <InfoLink href={`mailto:${siteConfig.supportEmail}?subject=${subject}`}>{siteConfig.supportEmail}</InfoLink>{" "}
              with &ldquo;Careers&rdquo; in the subject.
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ink">Earn with Asoose</h2>
          <p className="mt-2 text-slate-600">
            Partners apply in the Asoose app: download it, choose the partner type you want to apply as, and submit your
            details. Our team reviews each application before you can start.
          </p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {partners.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4 rounded-2xl p-5 ring-1 ring-slate-200/70">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span>
                  <span className="block font-semibold text-ink">{title}</span>
                  <span className="block text-sm text-slate-600">{text}</span>
                </span>
              </li>
            ))}
          </ul>
          <a
            href={siteConfig.appDownloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex h-11 items-center rounded-full bg-ink px-5 text-sm font-semibold text-white hover:bg-ink/90"
          >
            Get the Asoose app
          </a>
        </section>
      </Container>
    </>
  );
}
