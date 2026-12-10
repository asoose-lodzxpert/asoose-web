import type { Metadata } from "next";
import { InfoHeader, InfoLink, LegalDocument, type DocSection } from "@/components/info/InfoPage";
import { routes, siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of service",
  description: "The terms that apply when you use Asoose.",
};

// Same text as the app's Legal screen (terms_privacy_page.dart).
const sections: DocSection[] = [
  {
    id: "acceptance",
    title: "Acceptance of Terms",
    body: (
      <p>
        By creating an account or using Asoose, you confirm that you are at least 18 years old, have the legal capacity to
        enter into these terms, and agree to comply with them. If you do not agree, do not use the app.
      </p>
    ),
  },
  {
    id: "services",
    title: "Our Services",
    body: (
      <p>
        Asoose is an on-demand platform connecting customers with local vendors, restaurants, and independent
        riders/drivers for food delivery, grocery delivery, ride-hailing, and parcel logistics. We act as an intermediary and
        are not directly responsible for the quality of goods or services provided by third-party vendors.
      </p>
    ),
  },
  {
    id: "accounts",
    title: "User Accounts",
    body: (
      <p>
        You are responsible for maintaining the confidentiality of your account credentials and for all activity that
        occurs under your account. Notify us immediately at{" "}
        <InfoLink href={`mailto:${siteConfig.supportEmail}`}>{siteConfig.supportEmail}</InfoLink> if you suspect
        unauthorised access. We reserve the right to suspend or terminate accounts that violate these terms.
      </p>
    ),
  },
  {
    id: "orders",
    title: "Orders and Payments",
    body: (
      <p>
        All orders placed through Asoose are subject to acceptance by the vendor. Prices displayed include applicable taxes
        unless stated otherwise. Payment is processed securely at the time of order. Asoose is not liable for payment
        failures caused by your bank or card issuer.
      </p>
    ),
  },
  {
    id: "refunds",
    title: "Cancellations and Refunds",
    body: (
      <p>
        You may cancel an order before it is accepted by the vendor. Once accepted, cancellations are subject to the
        vendor&apos;s policy. Refunds for eligible orders are processed within 5–7 business days to your original payment
        method or Asoose wallet. See our <InfoLink href={routes.refunds}>refund policy</InfoLink> for details by service.
      </p>
    ),
  },
  {
    id: "prohibited",
    title: "Prohibited Activities",
    body: (
      <p>
        You agree not to: use the platform for fraudulent purposes; manipulate ratings or reviews; resell access to the
        service; interfere with or disrupt platform infrastructure; or engage in any unlawful conduct. Violations may result
        in immediate account termination.
      </p>
    ),
  },
  {
    id: "ip",
    title: "Intellectual Property",
    body: (
      <p>
        All content, trademarks, logos, and software within Asoose are owned by or licensed to {siteConfig.legalName}. You
        may not copy, reproduce, or distribute any content without our express written consent.
      </p>
    ),
  },
  {
    id: "liability",
    title: "Limitation of Liability",
    body: (
      <p>
        To the maximum extent permitted by law, Asoose shall not be liable for any indirect, incidental, or consequential
        damages arising from your use of the platform, including but not limited to loss of data, revenue, or goodwill.
      </p>
    ),
  },
  {
    id: "law",
    title: "Governing Law",
    body: (
      <p>
        These terms are governed by and construed in accordance with the laws of the Federal Republic of Nigeria. Any
        disputes shall be subject to the exclusive jurisdiction of the Nigerian courts.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to Terms",
    body: (
      <p>
        We may update these terms from time to time. We will notify you of material changes via email or an in-app notice.
        Continued use of the app after changes take effect constitutes your acceptance of the updated terms.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact Us",
    body: (
      <>
        <p>If you have questions about these Terms, please contact us at:</p>
        <p>
          Email: <InfoLink href={`mailto:${siteConfig.supportEmail}`}>{siteConfig.supportEmail}</InfoLink>
          <br />
          Address: {siteConfig.address}.
        </p>
      </>
    ),
  },
];

export default function TermsPage() {
  return (
    <>
      <InfoHeader
        eyebrow="Legal"
        title="Terms of service"
        updated="July 1, 2025"
        intro="Welcome to Asoose. By accessing or using our app, you agree to be bound by these Terms of Service. Please read them carefully."
      />
      <LegalDocument sections={sections} />
    </>
  );
}
