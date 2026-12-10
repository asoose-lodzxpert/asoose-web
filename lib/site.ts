export const siteConfig = {
  name: "Asoose",
  tagline: "Food, rides, parcels & more in one app",
  description:
    "Order food and groceries, book rides, send parcels, reserve stays and pay with one secure wallet. Asoose brings your everyday essentials together.",
  appDownloadUrl: "https://onelink.to/8w37fy",
} as const;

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
    links: ["Food delivery", "Rides", "Parcels", "Grocery & pharmacy", "Stays"],
  },
  {
    title: "Partners",
    links: ["Become a vendor", "Become a rider", "Become a driver", "List a property"],
  },
  {
    title: "Company",
    links: ["About us", "Careers", "Contact", "Help centre"],
  },
  {
    title: "Legal",
    links: ["Terms of service", "Privacy policy", "Refund policy"],
  },
] as const;

export const socialLinks = ["Instagram", "X", "LinkedIn"] as const;
