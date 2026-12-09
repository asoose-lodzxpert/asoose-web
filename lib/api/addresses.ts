import { apiRequest } from "./client";

export type AddressLabel = "HOME" | "WORK" | "OTHER";

export interface Address {
  id: string;
  label: AddressLabel;
  street: string;
  apartment: string | null;
  city: string;
  state: string;
  latitude: number;
  longitude: number;
  instructions: string | null;
  isDefault: boolean;
  /** False when the address sits outside every delivery area. */
  serviceAvailable: boolean;
}

export interface NewAddress {
  label: AddressLabel;
  latitude: number;
  longitude: number;
  street: string;
  apartment?: string;
  instructions?: string;
  placeId?: string;
}

export interface PlaceLocation {
  lat: number;
  lng: number;
  address: string;
  placeId: string;
}

export const addressesApi = {
  list: (signal?: AbortSignal) => apiRequest<Address[]>("/addresses", { auth: true, signal }),

  /** Rejected with a 400 when the location is outside every delivery area. */
  create: (address: NewAddress) =>
    apiRequest<Address>("/addresses", { method: "POST", auth: true, body: address }),

  setDefault: (id: string) =>
    apiRequest<Address>(`/addresses/${encodeURIComponent(id)}/default`, { method: "PATCH", auth: true }),

  remove: (id: string) =>
    apiRequest<unknown>(`/addresses/${encodeURIComponent(id)}`, { method: "DELETE", auth: true }),
};

/** Reverse geocoding via the backend, for when the browser has no Maps key. */
export const mapsApi = {
  reverseGeocode: (lat: number, lng: number) =>
    apiRequest<PlaceLocation>("/maps/reverse-geocode", { query: { lat, lng } }),
};

export const walletApi = {
  get: (signal?: AbortSignal) =>
    apiRequest<{ availableBalance: number; balance: number }>("/wallet/me", { auth: true, signal }),
};
