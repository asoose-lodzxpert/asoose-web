import { apiRequest } from "./client";

export interface City {
  id: string;
  name: string;
  state: string;
}

export interface ResolvedCity {
  city: City | null;
  /** False when the coordinates fall outside every city Asoose serves. */
  serviceAvailable: boolean;
}

export const locationsApi = {
  activeCities: (signal?: AbortSignal) => apiRequest<City[]>("/locations/active", { signal }),

  resolveCity: (latitude: number, longitude: number) =>
    apiRequest<ResolvedCity>("/locations/resolve-city", {
      method: "POST",
      body: { latitude, longitude },
    }),
};
