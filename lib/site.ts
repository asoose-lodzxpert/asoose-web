export const siteConfig = {
  name: "Asoose",
  tagline: "Food, rides, parcels & more in one app",
  description:
    "Order food and groceries, book rides, send parcels, reserve stays and pay with one secure wallet. Asoose brings your everyday essentials together.",
  appDownloadUrl: "https://onelink.to/8w37fy",
  legalName: "Asoose Technologies Ltd",
  supportEmail: "support@asoose.ng",
  /** Same support line as the app's WHATSAPP_SUPPORT_NUMBER. */
  whatsAppNumber: "+2348061966145",
  whatsAppDisplay: "+234 806 196 6145",
  address: "Suite B17 Musty Global Plaza, Old GRA, Maiduguri",
} as const;

/** WhatsApp chat link with the app's opening message. */
export const whatsAppUrl = `https://wa.me/${siteConfig.whatsAppNumber.replace(/\D/g, "")}?text=${encodeURIComponent(
  "Hello Asoose Support, I need help with my account or a service.",
)}`;

export const routes = {
  home: "/",
  /** Shop home: featured dishes, products and vendors near the visitor. */
  shop: "/home",
  login: "/login",
  signup: "/signup",
  verifyEmail: "/verify-email",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  account: "/account",
  checkout: "/checkout",
  orders: "/orders",
  /** Send a package: pickup, one or more drop-offs, pay. */
  send: "/send",
  deliveries: "/deliveries",
  ride: "/ride",
  rides: "/rides",
  stays: "/stays",
  stayBookings: "/stays/bookings",
  about: "/about",
  careers: "/careers",
  contact: "/contact",
  help: "/help",
  terms: "/terms",
  privacy: "/privacy",
  refunds: "/refunds",
} as const;

/**
 * Shareable links to catalog pages. The site is a static export, so the item
 * is passed as a query parameter rather than a path segment: these pages exist
 * once and load whatever vendor or item the link names, including ones added
 * after the last deploy. The mobile app can build these URLs to share.
 */
export const links = {
  vendor: (slug: string) => `/vendor/?slug=${encodeURIComponent(slug)}`,
  dish: (id: string) => `/dish/?id=${encodeURIComponent(id)}`,
  /** Accepts a product id or slug. */
  product: (idOrSlug: string) => `/product/?id=${encodeURIComponent(idOrSlug)}`,
  vendors: (type?: string) => (type ? `/vendors/?type=${encodeURIComponent(type)}` : "/vendors/"),
  search: (q: string, kind?: "DISH" | "PRODUCT") =>
    `/search/?q=${encodeURIComponent(q)}${kind ? `&kind=${kind}` : ""}`,
  order: (id: string) => `/order/?id=${encodeURIComponent(id)}`,
  delivery: (id: string) => `/delivery/?id=${encodeURIComponent(id)}`,
  /** Several deliveries sent and paid for together. */
  deliveryBatch: (batchId: string) => `/delivery/?batch=${encodeURIComponent(batchId)}`,
  /** Public tracking page; safe to share with the recipient. */
  track: (trackingId: string) => `/track/?id=${encodeURIComponent(trackingId)}`,
  ride: (id: string) => `/ride/trip/?id=${encodeURIComponent(id)}`,
  stay: (id: string, query?: Record<string, string | number | undefined>) => {
    const q = new URLSearchParams({ id });
    Object.entries(query ?? {}).forEach(([k, v]) => v !== undefined && v !== "" && q.set(k, String(v)));
    return `/stay/?${q.toString()}`;
  },
  stayBooking: (id: string) => `/stay/booking/?id=${encodeURIComponent(id)}`,
} as const;

export const footerNav = [
  {
    title: "Services",
    links: [
      { label: "Food delivery", href: links.vendors("RESTAURANT") },
      { label: "Rides", href: routes.ride },
      { label: "Parcels", href: routes.send },
      { label: "Groceries", href: links.vendors("GROCERY") },
      { label: "Pharmacy", href: links.vendors("PHARMACY") },
      { label: "Stays", href: routes.stays },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About us", href: routes.about },
      { label: "Careers", href: routes.careers },
      { label: "Contact", href: routes.contact },
      { label: "Help centre", href: routes.help },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Terms of service", href: routes.terms },
      { label: "Privacy policy", href: routes.privacy },
      { label: "Refund policy", href: routes.refunds },
    ],
  },
] as const;

/** Social profiles; an entry without an href is hidden until it's filled in. */
export const socialLinks: { label: string; href?: string }[] = [
  { label: "Instagram" },
  { label: "X" },
  { label: "LinkedIn" },
];
