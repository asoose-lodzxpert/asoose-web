import { apiRequest } from "./client";

/** How catalog requests are scoped: an explicit city, the visitor's coordinates, or nothing (all cities). */
export type LocationParams =
  | { cityId: string }
  | { lat: number; lng: number }
  | { cityId?: never; lat?: never; lng?: never };

export interface StoreSummary {
  id: string;
  name: string;
  slug: string;
  logo?: string | null;
  isOpen: boolean;
}

export interface StoreType {
  id: string;
  code: string;
  name: string;
  icon: string | null;
  isRestaurant: boolean;
}

export interface StorefrontCard {
  id: string;
  kind: "RESTAURANT" | "STORE";
  name: string;
  slug: string;
  type: string;
  description: string | null;
  logo: string | null;
  banner: string | null;
  rating: number;
  isOpen: boolean;
  isFeatured: boolean;
  preparationTime: number | null;
  minOrder: number | null;
  deliveryFee: number | null;
  restaurantId: string | null;
}

export interface OpeningHour {
  dayOfWeek?: number;
  day?: string;
  openTime?: string | null;
  closeTime?: string | null;
  isClosed?: boolean;
}

export interface StorefrontDetail extends StorefrontCard {
  address: string | null;
  openingHours: OpeningHour[];
}

export interface DishCard {
  id: string;
  name: string;
  description: string | null;
  image: string | null;
  price: number;
  category: string;
  store: StoreSummary | null;
}

export interface DishDetail extends DishCard {
  restaurantId: string;
  isAvailable: boolean;
  isVegetarian: boolean;
  isVegan: boolean;
  isGlutenFree: boolean;
  spicyLevel: number;
  prepTime: number | null;
  calories: number | null;
}

export interface ProductCard {
  id: string;
  name: string;
  slug: string;
  image: string | null;
  price: number | null;
  basePrice: number;
  comparePrice: number | null;
  rating: number;
  store: StoreSummary | null;
}

export interface ProductDetail extends ProductCard {
  description: string | null;
  images: string[];
  /** null when the vendor doesn't track stock. */
  stock: number | null;
  isAvailable: boolean;
  isActive: boolean;
  totalReviews: number;
  category: { id: string; name: string; slug: string } | null;
  store: StoreSummary & { rating: number; deliveryFee: number | null; minOrder: number | null };
}

export interface HomeFeed {
  storeTypes: StoreType[];
  featuredStorefronts: StorefrontCard[];
  topRatedStorefronts: StorefrontCard[];
  newStorefronts: StorefrontCard[];
  openNow: StorefrontCard[];
  featuredProducts: ProductCard[];
  featuredDishes: DishCard[];
}

/** A menu item as listed on a restaurant's storefront. */
export interface MenuItem {
  id: string;
  restaurantId: string;
  name: string;
  description: string | null;
  price: number;
  category: string;
  image: string | null;
  isAvailable: boolean;
  isFeatured: boolean;
}

/** A product as listed on a store's storefront. */
export interface StoreProduct {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number | null;
  basePrice: number;
  comparePrice: number | null;
  image: string | null;
  isAvailable: boolean;
  categoryId: string | null;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export type StorefrontItems =
  | { kind: "RESTAURANT"; restaurantId: string; menu: Record<string, MenuItem[]> }
  | { kind: "STORE"; products: StoreProduct[]; pagination: Pagination };

export interface StorefrontCategory {
  id: string;
  name: string;
  slug: string;
  itemCount: number;
}

export interface SearchResults {
  q: string;
  products: { items: ProductCard[]; pagination: Pagination } | null;
  dishes: { items: DishCard[]; pagination: Pagination } | null;
}

export type SearchKind = "ALL" | "DISH" | "PRODUCT";

/** Product price falls back to basePrice when no sale price is set. */
export const productPrice = (product: { price: number | null; basePrice: number }) =>
  product.price ?? product.basePrice;

export const catalogApi = {
  home: async (location: LocationParams, signal?: AbortSignal): Promise<HomeFeed> => {
    const feed = await apiRequest<Partial<HomeFeed>>("/catalog/home", { query: { ...location, limit: 12 }, signal });
    // Every list defaults to empty, so a backend that predates a section
    // (featuredDishes was added later) leaves it out instead of crashing the page.
    return {
      storeTypes: feed.storeTypes ?? [],
      featuredStorefronts: feed.featuredStorefronts ?? [],
      topRatedStorefronts: feed.topRatedStorefronts ?? [],
      newStorefronts: feed.newStorefronts ?? [],
      openNow: feed.openNow ?? [],
      featuredProducts: feed.featuredProducts ?? [],
      featuredDishes: feed.featuredDishes ?? [],
    };
  },

  storefronts: (
    params: LocationParams & { type?: string; isOpen?: boolean; page?: number; limit?: number },
    signal?: AbortSignal,
  ) =>
    apiRequest<{ storefronts: StorefrontCard[]; pagination: Pagination }>("/catalog/storefronts", {
      query: params,
      signal,
    }),

  storefront: (slug: string, signal?: AbortSignal) =>
    apiRequest<StorefrontDetail>(`/catalog/storefronts/${encodeURIComponent(slug)}`, { signal }),

  storefrontItems: (
    slug: string,
    params: { page?: number; limit?: number; categoryId?: string; search?: string } = {},
    signal?: AbortSignal,
  ) =>
    apiRequest<StorefrontItems>(`/catalog/storefronts/${encodeURIComponent(slug)}/items`, {
      query: params,
      signal,
    }),

  storefrontCategories: (slug: string, signal?: AbortSignal) =>
    apiRequest<{ kind: string; categories: StorefrontCategory[] }>(
      `/catalog/storefronts/${encodeURIComponent(slug)}/categories`,
      { signal },
    ),

  search: (
    params: LocationParams & { q: string; kind: SearchKind; page?: number; limit?: number },
    signal?: AbortSignal,
  ) => apiRequest<SearchResults>("/catalog/search", { query: params, signal }),

  dish: (id: string, signal?: AbortSignal) =>
    apiRequest<DishDetail>(`/catalog/dishes/${encodeURIComponent(id)}`, { signal }),

  /** Accepts a product id or slug. */
  product: (idOrSlug: string, signal?: AbortSignal) =>
    apiRequest<ProductDetail>(`/vendors/products/${encodeURIComponent(idOrSlug)}`, { signal }),
};
