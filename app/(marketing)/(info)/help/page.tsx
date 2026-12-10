import type { Metadata } from "next";
import { ChevronDown, Mail, MessageCircle } from "lucide-react";
import { InfoHeader, InfoLink } from "@/components/info/InfoPage";
import { faqs as generalFaqs } from "@/components/landing/FAQ";
import { Container } from "@/components/ui/Container";
import { routes, siteConfig, whatsAppUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Help centre",
  description: "Answers about orders, deliveries, rides, stays, payments, refunds and your account.",
};

type Faq = { q: string; a: React.ReactNode };

const topics: { id: string; title: string; faqs: Faq[] }[] = [
  {
    id: "general",
    title: "Getting started",
    faqs: generalFaqs,
  },
  {
    id: "orders",
    title: "Orders and deliveries",
    faqs: [
      {
        q: "Where can I see my orders?",
        a: (
          <>
            Signed in, go to <InfoLink href={routes.orders}>My orders</InfoLink> for food and shopping, or{" "}
            <InfoLink href={routes.deliveries}>My deliveries</InfoLink> for packages you sent.
          </>
        ),
      },
      {
        q: "Can I cancel an order?",
        a: "Yes, from the order page until the vendor starts preparing it. Deliveries can be cancelled until a rider accepts them.",
      },
      {
        q: "How do I track a package?",
        a: (
          <>
            Open it from My deliveries to follow your rider live once one is assigned. Anyone with the tracking ID can also
            check its progress on the <InfoLink href="/track/">tracking page</InfoLink>.
          </>
        ),
      },
    ],
  },
  {
    id: "rides-stays",
    title: "Rides and stays",
    faqs: [
      {
        q: "How do I book a ride?",
        a: (
          <>
            Go to <InfoLink href={routes.ride}>Book a ride</InfoLink>, set your pickup and drop-off, choose how to pay, and
            book now or schedule it for later. You can also book for someone else.
          </>
        ),
      },
      {
        q: "What is the pickup code?",
        a: "Once your driver is assigned, get the pickup code on your ride page and show it to your driver when they arrive. It starts the trip.",
      },
      {
        q: "How do I book a stay?",
        a: (
          <>
            Browse <InfoLink href={routes.stays}>stays</InfoLink>, pick your dates and guests, choose a room and confirm. Your
            bookings are under <InfoLink href={routes.stayBookings}>My stays</InfoLink>.
          </>
        ),
      },
    ],
  },
  {
    id: "payments",
    title: "Payments and refunds",
    faqs: [
      {
        q: "Which payment methods can I use?",
        a: "Your Asoose wallet, or card, bank transfer and USSD through Paystack. Some rides can also be paid on arrival.",
      },
      {
        q: "When will I get my refund?",
        a: (
          <>
            Wallet payments for cancelled rides, deliveries and stays go straight back to your wallet. Card payments and food
            or shop orders are refunded by our team, usually within 5–7 business days. Read the full{" "}
            <InfoLink href={routes.refunds}>refund policy</InfoLink>.
          </>
        ),
      },
    ],
  },
  {
    id: "account",
    title: "Your account",
    faqs: [
      {
        q: "I forgot my password",
        a: (
          <>
            Use <InfoLink href={routes.forgotPassword}>Forgot password</InfoLink> on the login page and we&apos;ll email you a
            reset link.
          </>
        ),
      },
      {
        q: "How do I update my details or addresses?",
        a: (
          <>
            Go to <InfoLink href={routes.account}>your profile</InfoLink> to edit your name and phone, manage saved
            addresses and change your password.
          </>
        ),
      },
      {
        q: "How do I delete my account or my data?",
        a: (
          <>
            Email <InfoLink href={`mailto:${siteConfig.supportEmail}`}>{siteConfig.supportEmail}</InfoLink> from the address
            on your account. See our <InfoLink href={routes.privacy}>privacy policy</InfoLink> for what we keep and why.
          </>
        ),
      },
    ],
  },
];

export default function HelpPage() {
  return (
    <>
      <InfoHeader eyebrow="Help centre" title="How can we help?" intro="Quick answers to common questions. Can't find yours? Our team is a message away." />
      <Container className="max-w-4xl py-10 sm:py-14">
        <nav aria-label="Topics" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          {topics.map((topic) => (
            <a
              key={topic.id}
              href={`#${topic.id}`}
              className="shrink-0 rounded-full bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
            >
              {topic.title}
            </a>
          ))}
        </nav>

        <div className="mt-10 space-y-12">
          {topics.map((topic) => (
            <section key={topic.id} id={topic.id} className="scroll-mt-24">
              <h2 className="text-xl font-bold text-ink">{topic.title}</h2>
              <div className="mt-4 divide-y divide-slate-200 rounded-3xl border border-slate-200">
                {topic.faqs.map(({ q, a }) => (
                  <details key={q} className="group px-5 py-4 sm:px-6">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink">
                      {q}
                      <ChevronDown className="size-5 shrink-0 text-slate-400 transition-transform group-open:rotate-180" aria-hidden />
                    </summary>
                    <p className="mt-3 leading-relaxed text-slate-600">{a}</p>
                  </details>
                ))}
              </div>
            </section>
          ))}
        </div>

        <section className="mt-14 rounded-3xl bg-ink p-6 text-white sm:p-8">
          <h2 className="text-xl font-bold">Still need help?</h2>
          <p className="mt-1 text-white/75">Chat with our support team, or email us any time.</p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <a
              href={whatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 text-sm font-semibold text-white hover:bg-[#1EBE5A]"
            >
              <MessageCircle className="size-4" aria-hidden /> Chat on WhatsApp
            </a>
            <a
              href={`mailto:${siteConfig.supportEmail}`}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white/10 px-5 text-sm font-semibold text-white hover:bg-white/20"
            >
              <Mail className="size-4" aria-hidden /> {siteConfig.supportEmail}
            </a>
          </div>
        </section>
      </Container>
    </>
  );
}
