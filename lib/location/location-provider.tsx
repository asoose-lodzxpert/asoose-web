"use client";

import { useQuery } from "@tanstack/react-query";
import { createContext, use, useCallback, useEffect, useMemo, useState } from "react";
import type { LocationParams } from "@/lib/api/catalog";
import { locationsApi, type City } from "@/lib/api/locations";

/**
 * Where the visitor is shopping from.
 *
 * By default every catalog request carries the browser's coordinates, which
 * the backend resolves to a city. Picking a city from the header dropdown
 * overrides that until the visitor switches back to "Use my location".
 */

type GeoStatus = "locating" | "located" | "denied" | "unsupported";

interface LocationContextValue {
  geoStatus: GeoStatus;
  coords: { lat: number; lng: number } | null;
  /** City chosen from the dropdown, if any. */
  selectedCity: City | null;
  /** City the coordinates resolve to; null when outside every service area. */
  detectedCity: City | null;
  /** False when the coordinates fall outside every city Asoose serves. */
  serviceAvailable: boolean;
  /** Params for catalog requests. Null while the location is still being determined. */
  params: LocationParams | null;
  /** Label for the location picker. */
  label: string;
  cities: City[];
  selectCity: (city: City) => void;
  detectLocation: () => void;
}

const LocationContext = createContext<LocationContextValue | null>(null);

const CITY_KEY = "asoose.city";

function readSavedCity(): City | null {
  try {
    const raw = window.localStorage.getItem(CITY_KEY);
    return raw ? (JSON.parse(raw) as City) : null;
  } catch {
    return null;
  }
}

function saveCity(city: City | null) {
  try {
    if (city) window.localStorage.setItem(CITY_KEY, JSON.stringify(city));
    else window.localStorage.removeItem(CITY_KEY);
  } catch {
    // Storage unavailable: the choice lasts for this page view.
  }
}

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const [geoStatus, setGeoStatus] = useState<GeoStatus>("locating");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  // `undefined` until the saved choice has been read on the client.
  const [selectedCity, setSelectedCity] = useState<City | null | undefined>(undefined);

  const locate = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setGeoStatus("unsupported");
      return;
    }
    setGeoStatus("locating");
    navigator.geolocation.getCurrentPosition(
      ({ coords: c }) => {
        setCoords({ lat: Number(c.latitude.toFixed(5)), lng: Number(c.longitude.toFixed(5)) });
        setGeoStatus("located");
      },
      () => setGeoStatus("denied"),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 10 * 60_000 },
    );
  }, []);

  // Read the saved city and ask for the browser location once, after hydration.
  useEffect(() => {
    const saved = readSavedCity();
    const timer = window.setTimeout(() => {
      setSelectedCity(saved);
      locate();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [locate]);

  const { data: cities = [] } = useQuery({
    queryKey: ["cities"],
    queryFn: ({ signal }) => locationsApi.activeCities(signal),
    staleTime: 60 * 60_000,
  });

  const { data: resolved } = useQuery({
    queryKey: ["resolve-city", coords?.lat, coords?.lng],
    queryFn: () => locationsApi.resolveCity(coords!.lat, coords!.lng),
    enabled: coords !== null,
    staleTime: Infinity,
  });

  const selectCity = useCallback((city: City) => {
    saveCity(city);
    setSelectedCity(city);
  }, []);

  const detectLocation = useCallback(() => {
    saveCity(null);
    setSelectedCity(null);
    locate();
  }, [locate]);

  const value = useMemo<LocationContextValue>(() => {
    const detectedCity = resolved?.city ?? null;
    const serviceAvailable = resolved?.serviceAvailable ?? true;
    const pending = selectedCity === undefined || (!selectedCity && geoStatus === "locating");

    let params: LocationParams | null = null;
    if (!pending) {
      if (selectedCity) params = { cityId: selectedCity.id };
      else if (coords) params = { lat: coords.lat, lng: coords.lng };
      else params = {};
    }

    const label = selectedCity
      ? selectedCity.name
      : detectedCity
        ? detectedCity.name
        : geoStatus === "locating"
          ? "Locating…"
          : coords && !serviceAvailable
            ? "Outside our area"
            : "Choose city";

    return {
      geoStatus,
      coords,
      selectedCity: selectedCity ?? null,
      detectedCity,
      serviceAvailable: selectedCity ? true : serviceAvailable,
      params,
      label,
      cities,
      selectCity,
      detectLocation,
    };
  }, [geoStatus, coords, selectedCity, resolved, cities, selectCity, detectLocation]);

  return <LocationContext value={value}>{children}</LocationContext>;
}

export function useLocation(): LocationContextValue {
  const context = use(LocationContext);
  if (!context) throw new Error("useLocation must be used within <LocationProvider>");
  return context;
}
