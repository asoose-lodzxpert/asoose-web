import type { Metadata } from "next";
import { LifeBuoy, Mail, MapPin, MessageCircle } from "lucide-react";
import { InfoHeader } from "@/components/info/InfoPage";
import { Container } from "@/components/ui/Container";
import { routes, siteConfig, whatsAppUrl } from "@/lib/site";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Contact",
  description: "Reach the Asoose support team by WhatsApp or email.",
};

export default function ContactPage() {
  const channels = [
    {
      icon: MessageCircle,
      title: "Chat on WhatsApp",
      text: "Start a conversation with our team on WhatsApp for general help.",
      action: siteConfig.whatsAppDisplay,
      href: whatsAppUrl,
      tone: "bg-[#E8F8EE] text-[#1EA952]",
    },
    {
      icon: Mail,
      title: "Email us",
      text: "For account, payment, privacy or partnership questions.",
      action: siteConfig.supportEmail,
      href: `mailto:${siteConfig.supportEmail}`,
      tone: "bg-brand-50 text-brand-600",
    },
  ];
  return (
    <>
      <InfoHeader eyebrow="Contact" title="We're here to help" intro="Questions about an order, a ride, a delivery or your account? Get in touch." />
      <Container className="max-w-4xl space-y-6 py-12 sm:py-16">
        <ul className="grid gap-4 sm:grid-cols-2">
          {channels.map(({ icon: Icon, title, text, action, href, tone }) => (
            <li key={title}>
              <a
                href={href}
                {...(href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}
                className="flex h-full flex-col rounded-3xl p-6 ring-1 ring-slate-200 transition-shadow hover:shadow-lg hover:shadow-ink/5"
              >
                <span className={`grid size-12 place-items-center rounded-2xl ${tone}`}>
                  <Icon className="size-6" aria-hidden />
                </span>
                <span className="mt-4 text-lg font-bold text-ink">{title}</span>
                <span className="mt-1 flex-1 text-sm text-slate-600">{text}</span>
                <span className="mt-4 break-all font-semibold text-brand-700">{action}</span>
              </a>
            </li>
          ))}
        </ul>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex gap-4 rounded-3xl bg-slate-50 p-6 ring-1 ring-slate-200/70">
            <MapPin className="size-6 shrink-0 text-brand-600" aria-hidden />
            <div>
              <p className="font-semibold text-ink">Office</p>
              <p className="mt-1 text-sm text-slate-600">{siteConfig.address}</p>
            </div>
          </div>
          <Link href={routes.help} className="flex gap-4 rounded-3xl bg-slate-50 p-6 ring-1 ring-slate-200/70 hover:bg-slate-100">
            <LifeBuoy className="size-6 shrink-0 text-brand-600" aria-hidden />
            <div>
              <p className="font-semibold text-ink">Help centre</p>
              <p className="mt-1 text-sm text-slate-600">Answers to common questions about orders, payments and refunds.</p>
            </div>
          </Link>
        </div>

        <p className="text-sm text-slate-500">
          Problem with a specific order, ride or delivery? Open it in the Asoose app and raise a dispute so our team has all
          the details.
        </p>
      </Container>
    </>
  );
}
