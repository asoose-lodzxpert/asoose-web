"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  APILoadingStatus,
  Map,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
  type MapEvent,
} from "@vis.gl/react-google-maps";
import { Loader2, LocateFixed, MapPin, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/Alert";

/** The spot under the map pin and Google's address for it. */
export interface PickedLocation {
  lat: number;
  lng: number;
  zoom: number;
  address: string;
  placeId?: string;
  /** True while the address for a new spot is being looked up. */
  resolving: boolean;
}

/** Below this zoom the pin is too rough for a rider to find the door. */
export const MIN_PIN_ZOOM = 15;

/** What riders read; coordinates when Google has no name for the spot. */
export const addressFor = (picked: PickedLocation) =>
  picked.address || `Pinned location (${picked.lat.toFixed(5)}, ${picked.lng.toFixed(5)})`;

/** Roughly the middle of Nigeria, shown before we know where the customer is. */
const COUNTRY_VIEW = { center: { lat: 9.08, lng: 8.68 }, zoom: 6 };
const STREET_ZOOM = 17;

type Suggestion = { id: string; title: string; subtitle: string; prediction: google.maps.places.PlacePrediction };

/**
 * Google Maps place picker: search for a place, or use the device location,
 * then drag the map so the fixed centre pin sits on the door. Reports the pin
 * and Google's address for it on every settle.
 */
export function MapPlacePicker({
  start,
  onChange,
  mapId = "place-map",
  placeholder = "Search for your street, estate or landmark",
}: {
  start: google.maps.LatLngLiteral | null;
  onChange: (location: PickedLocation) => void;
  /** Unique per mounted map, so useMap finds the right one. */
  mapId?: string;
  placeholder?: string;
}) {
  const status = useApiLoadingStatus();
  const map = useMap(mapId);
  const places = useMapsLibrary("places");
  const geocoding = useMapsLibrary("geocoding");

  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  /** Which query the current suggestions answer, so we never show "no matches" before searching. */
  const [searchedFor, setSearchedFor] = useState("");
  const [searchFailed, setSearchFailed] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState<string | null>(null);
  const listId = useId();

  const sessionToken = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  /** Address for the next settle, when we already know it (a picked search result). */
  const knownAddress = useRef<{ address: string; placeId: string } | null>(null);
  const geocodeSeq = useRef(0);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // Place suggestions, biased to where the map is looking.
  useEffect(() => {
    const input = query.trim();
    if (!places || input.length < 3) return;
    const timer = setTimeout(async () => {
      sessionToken.current ??= new places.AutocompleteSessionToken();
      try {
        const center = map?.getCenter();
        const { suggestions: results } = await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input,
          sessionToken: sessionToken.current,
          includedRegionCodes: ["ng"],
          ...(center && map && map.getZoom()! >= 10 ? { locationBias: center } : {}),
        });
        setSuggestions(
          results.flatMap(({ placePrediction: p }) =>
            p ? [{ id: p.placeId, title: p.mainText?.text ?? p.text.text, subtitle: p.secondaryText?.text ?? "", prediction: p }] : [],
          ),
        );
        setSearchFailed(false);
      } catch (error) {
        // Usually a key problem: billing off, Places API (New) not enabled, or this site not allowed.
        console.error("Google Places autocomplete failed", error);
        setSuggestions([]);
        setSearchFailed(true);
      } finally {
        setSearchedFor(input);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query, places, map]);

  async function pickSuggestion(suggestion: Suggestion) {
    setSuggestionsOpen(false);
    setQuery(suggestion.title);
    const place = suggestion.prediction.toPlace();
    await place.fetchFields({ fields: ["location", "formattedAddress", "displayName"] });
    sessionToken.current = null; // A session ends with the place lookup.
    if (!place.location || !map) return;
    // Keep the place's name ("Shoprite Ikeja") when the formatted address leaves it out.
    const name = place.displayName ?? "";
    const formatted = place.formattedAddress ?? name;
    knownAddress.current = {
      address: name && !formatted.includes(name) ? `${name}, ${formatted}` : formatted,
      placeId: place.id,
    };
    map.setCenter(place.location);
    map.setZoom(STREET_ZOOM);
  }

  function locateMe() {
    if (!("geolocation" in navigator)) {
      setLocateError("Your browser can't share its location. Search for your street instead.");
      return;
    }
    setLocating(true);
    setLocateError(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        map?.setCenter({ lat: coords.latitude, lng: coords.longitude });
        map?.setZoom(STREET_ZOOM);
      },
      () => {
        setLocating(false);
        setLocateError("We couldn't get your location. Allow location access, or search for your street.");
      },
      { enableHighAccuracy: true, timeout: 15_000 },
    );
  }

  // Each time the map settles, the pin is wherever the centre is.
  async function handleIdle(event: MapEvent) {
    const center = event.map.getCenter();
    const zoom = event.map.getZoom() ?? 0;
    if (!center) return;
    const at = { lat: center.lat(), lng: center.lng() };

    const known = knownAddress.current;
    knownAddress.current = null;
    if (known) {
      onChangeRef.current({ ...at, zoom, address: known.address, placeId: known.placeId, resolving: false });
      return;
    }
    if (!geocoding || zoom < MIN_PIN_ZOOM) {
      onChangeRef.current({ ...at, zoom, address: "", resolving: false });
      return;
    }

    const seq = ++geocodeSeq.current;
    onChangeRef.current({ ...at, zoom, address: "", resolving: true });
    try {
      const { results } = await new geocoding.Geocoder().geocode({ location: at });
      if (seq !== geocodeSeq.current) return;
      // Plus codes ("7FG8+2X Maiduguri") mean nothing to a rider; prefer a street address.
      const best = results.find((r) => !r.types.includes("plus_code")) ?? results[0];
      onChangeRef.current({ ...at, zoom, address: best?.formatted_address ?? "", placeId: best?.place_id, resolving: false });
    } catch {
      if (seq === geocodeSeq.current) onChangeRef.current({ ...at, zoom, address: "", resolving: false });
    }
  }

  if (status === APILoadingStatus.AUTH_FAILURE || status === APILoadingStatus.FAILED) {
    return (
      <Alert tone="error" className="mt-4">
        The map couldn&apos;t load. Check the Google Maps key and its allowed websites.
      </Alert>
    );
  }

  const showSuggestions = suggestionsOpen && query.trim().length >= 3;

  return (
    <>
      <div className="relative mt-4">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setSuggestionsOpen(true);
          }}
          onFocus={() => setSuggestionsOpen(true)}
          onBlur={() => setTimeout(() => setSuggestionsOpen(false), 150)}
          placeholder={placeholder}
          aria-label={placeholder}
          role="combobox"
          aria-expanded={showSuggestions}
          aria-controls={listId}
          aria-autocomplete="list"
          autoComplete="off"
          className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm placeholder:text-slate-400 focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
        />
        {showSuggestions && (
          <ul
            id={listId}
            role="listbox"
            className="absolute inset-x-0 top-full z-20 mt-1 max-h-64 overflow-y-auto rounded-xl bg-white py-1 shadow-xl ring-1 ring-slate-200"
          >
            {searchedFor !== query.trim() ? (
              <li className="px-4 py-3 text-sm text-slate-500">Searching…</li>
            ) : searchFailed ? (
              <li className="px-4 py-3 text-sm text-slate-500">
                Address search isn&apos;t available right now. Drag the map or use your location instead.
              </li>
            ) : suggestions.length === 0 ? (
              <li className="px-4 py-3 text-sm text-slate-500">
                No matches. Try a nearby landmark, or drag the map.
              </li>
            ) : (
              suggestions.map((suggestion) => (
                <li key={suggestion.id} role="option" aria-selected={false}>
                  <button
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => void pickSuggestion(suggestion)}
                    className="flex w-full items-start gap-2.5 px-4 py-2.5 text-left hover:bg-slate-50"
                  >
                    <MapPin className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-ink">{suggestion.title}</span>
                      {suggestion.subtitle && (
                        <span className="block truncate text-xs text-slate-500">{suggestion.subtitle}</span>
                      )}
                    </span>
                  </button>
                </li>
              ))
            )}
          </ul>
        )}
      </div>

      <div className="relative mt-3 h-64 overflow-hidden rounded-2xl bg-slate-100 ring-1 ring-slate-200 sm:h-80">
        <Map
          id={mapId}
          defaultCenter={start ?? COUNTRY_VIEW.center}
          defaultZoom={start ? STREET_ZOOM : COUNTRY_VIEW.zoom}
          gestureHandling="greedy"
          disableDefaultUI
          zoomControl
          clickableIcons={false}
          onIdle={(event) => void handleIdle(event)}
          className="absolute inset-0"
        />
        {status !== APILoadingStatus.LOADED && (
          <div className="absolute inset-0 grid place-items-center">
            <Loader2 className="size-7 animate-spin text-brand-500" aria-label="Loading map" />
          </div>
        )}
        {/* Fixed centre pin; its tip marks the spot. */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full">
          <MapPin className="size-10 fill-brand-500 text-white drop-shadow-lg" strokeWidth={1.5} aria-hidden />
        </div>
        <span className="pointer-events-none absolute left-1/2 top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink/40" />
        <button
          type="button"
          onClick={locateMe}
          disabled={locating}
          className="absolute left-3 top-3 inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-sm font-semibold text-ink shadow-lg ring-1 ring-slate-200 hover:bg-slate-50 disabled:opacity-70"
        >
          <LocateFixed className={cn("size-4 text-brand-500", locating && "animate-spin")} aria-hidden />
          {locating ? "Locating…" : "Use my location"}
        </button>
      </div>
      {locateError && (
        <Alert tone="error" className="mt-3">
          {locateError}
        </Alert>
      )}
    </>
  );
}
