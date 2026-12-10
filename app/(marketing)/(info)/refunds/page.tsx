import type { Metadata } from "next";
import { InfoHeader, InfoLink, LegalDocument, type DocSection } from "@/components/info/InfoPage";
import { routes, siteConfig, whatsAppUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Refund policy",
  description: "When you can cancel on Asoose and how refunds reach you.",
};

// Mirrors what the backend enforces: the customer-cancellable statuses per
// service, instant wallet refunds for rides, parcels and stays, and refunds
// handled by the team for card payments and food & shop orders.
const sections: DocSection[] = [
  {
    id: "how",
    title: "How refunds are paid",
    body: (
      <ul>
        <li>
          <strong>Paid from your Asoose wallet:</strong> when a ride, parcel or stay is cancelled, the full amount goes
          straight back to your wallet.
        </li>
        <li>
          <strong>Paid by card, bank transfer or USSD:</strong> our team refunds you to your original payment method or your
          Asoose wallet, usually within 5–7 business days.
        </li>
        <li>Wallet balance can be used on any Asoose service.</li>
      </ul>
    ),
  },
  {
    id: "orders",
    title: "Food and shop orders",
    body: (
      <>
        <p>
          You can cancel an order from your order page until the vendor starts preparing it. After that, the order can no
          longer be cancelled.
        </p>
        <p>
          Refunds for cancelled orders are reviewed by our team and paid within 5–7 business days. If an order arrives
          incomplete, damaged or wrong, raise a dispute on the order in the Asoose app; approved refunds go to your wallet.
        </p>
      </>
    ),
  },
  {
    id: "rides",
    title: "Rides",
    body: (
      <>
        <p>
          You can cancel a ride while we are finding your driver, after a driver is assigned, and any time before a
          scheduled ride is picked up. Once your driver has accepted and is on the way, the ride can no longer be cancelled
          from the app or website.
        </p>
        <p>Rides paid from your wallet are refunded in full to your wallet. If you chose pay on arrival, nothing is charged.</p>
      </>
    ),
  },
  {
    id: "parcels",
    title: "Package deliveries",
    body: (
      <p>
        You can cancel a delivery until a rider accepts it, including scheduled deliveries. Deliveries paid from your
        wallet are refunded in full to your wallet straight away.
      </p>
    ),
  },
  {
    id: "stays",
    title: "Stays",
    body: (
      <p>
        You can cancel a stay while it is awaiting payment or confirmed, before you check in. The full amount, including
        the service fee, is refunded: wallet payments straight back to your wallet, card payments by our team.
      </p>
    ),
  },
  {
    id: "not-refundable",
    title: "When a refund isn't due",
    body: (
      <ul>
        <li>Orders, rides and deliveries that were completed as booked.</li>
        <li>Cancellations after the points above, such as an order already being prepared or a stay after check-in.</li>
        <li>Charges your bank or card issuer reverses or fails on its own; contact them directly.</li>
      </ul>
    ),
  },
  {
    id: "help",
    title: "Getting help",
    body: (
      <p>
        If a refund hasn&apos;t arrived within 7 business days, email{" "}
        <InfoLink href={`mailto:${siteConfig.supportEmail}`}>{siteConfig.supportEmail}</InfoLink> or{" "}
        <InfoLink href={whatsAppUrl}>chat with us on WhatsApp</InfoLink> with your order, ride, delivery or booking number.
        See also our <InfoLink href={routes.terms}>terms of service</InfoLink>.
      </p>
    ),
  },
];

export default function RefundsPage() {
  return (
    <>
      <InfoHeader
        eyebrow="Legal"
        title="Refund policy"
        updated="December 10, 2026"
        intro="When you can cancel on Asoose, and how and when your money comes back."
      />
      <LegalDocument sections={sections} />
    </>
  );
}
