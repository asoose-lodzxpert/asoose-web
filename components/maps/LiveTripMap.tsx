"use client";

import { useEffect, useRef, useState } from "react";
import {
  AdvancedMarker,
  APIProvider,
  APILoadingStatus,
  Map,
  useApiLoadingStatus,
  useMap,
} from "@vis.gl/react-google-maps";
import { Bike, Car, Loader2, MapPin, Radio } from "lucide-react";
import { config } from "@/lib/config";
import type { LiveLocation } from "@/lib/realtime/live-tracking";
import { cn } from "@/lib/utils";

type LatLng = google.maps.LatLngLiteral;

interface LiveTripMapProps {
  /** Unique per page, so useMap finds the right map. */
  id: string;
  pickup: LatLng | null;
  dropoff: LatLng | null;
  /** Latest driver/rider position, if any. */
  vehicle: LiveLocation | null;
  vehicleKind?: "car" | "bike";
  /** Shown under the map, e.g. "Driver approaching your pickup". */
  caption?: string;
  live?: boolean;
  className?: string;
}

/**
 * Read-only trip map: pickup, destination and the moving vehicle. The line
 * between stops is straight; road routes need the Directions API (billing).
 */
export function LiveTripMap(props: LiveTripMapProps) {
  if (!config.googleMapsApiKey) return <MapFallback {...props} />;
  return (
    <APIProvider apiKey={config.googleMapsApiKey} region="NG" language="en">
      <TripMap {...props} />
    </APIProvider>
  );
}

function TripMap({ id, pickup, dropoff, vehicle, vehicleKind = "car", caption, live, className }: LiveTripMapProps) {
  const status = useApiLoadingStatus();
  const center = pickup ?? dropoff ?? { lat: 9.08, lng: 8.68 };
  const VehicleIcon = vehicleKind === "bike" ? Bike : Car;
  const animated = useAnimatedPosition(vehicle ? { lat: vehicle.latitude, lng: vehicle.longitude } : null);

  if (status === APILoadingStatus.AUTH_FAILURE || status === APILoadingStatus.FAILED) {
    return <MapFallback id={id} pickup={pickup} dropoff={dropoff} vehicle={vehicle} caption={caption} live={live} className={className} />;
  }

  return (
    <div className={cn("overflow-hidden rounded-3xl bg-white ring-1 ring-slate-200/80", className)}>
      <div className="relative h-64 bg-slate-100 sm:h-80">
        <Map
          id={id}
          mapId="DEMO_MAP_ID"
          defaultCenter={center}
          defaultZoom={14}
          gestureHandling="cooperative"
          disableDefaultUI
          zoomControl
          clickableIcons={false}
          className="absolute inset-0"
        >
          {pickup && (
            <AdvancedMarker position={pickup} title="Pickup">
              <span className="grid size-8 place-items-center rounded-full bg-white shadow-lg ring-4 ring-brand-500">
                <span className="size-2.5 rounded-full bg-brand-500" />
              </span>
            </AdvancedMarker>
          )}
          {dropoff && (
            <AdvancedMarker position={dropoff} title="Destination">
              <MapPin className="size-9 -translate-y-1 fill-ink text-white drop-shadow-lg" strokeWidth={1.5} />
            </AdvancedMarker>
          )}
          {animated && (
            <AdvancedMarker position={animated} title="Your driver" zIndex={10}>
              <span className="grid size-10 place-items-center rounded-full bg-ink text-white shadow-xl ring-4 ring-white">
                <VehicleIcon className="size-5" aria-hidden />
              </span>
            </AdvancedMarker>
          )}
        </Map>
        <RouteLine mapId={id} from={pickup} to={dropoff} />
        <FitBounds mapId={id} points={[pickup, dropoff, vehicle ? { lat: vehicle.latitude, lng: vehicle.longitude } : null]} />
        {status !== APILoadingStatus.LOADED && (
          <div className="absolute inset-0 grid place-items-center">
            <Loader2 className="size-7 animate-spin text-brand-500" aria-label="Loading map" />
          </div>
        )}
      </div>
      <MapCaption caption={caption} live={live} vehicle={vehicle} />
    </div>
  );
}

function MapCaption({ caption, live, vehicle }: Pick<LiveTripMapProps, "caption" | "live" | "vehicle">) {
  if (!caption && !live) return null;
  const eta = vehicle?.etaSeconds !== undefined ? Math.max(1, Math.round(vehicle.etaSeconds / 60)) : null;
  const km = vehicle?.distanceMeters !== undefined ? (vehicle.distanceMeters / 1000).toFixed(1) : null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
      <span className="font-medium text-ink" aria-live="polite">
        {caption}
        {eta !== null && <span className="text-slate-500"> · about {eta} min{km ? ` (${km} km)` : ""}</span>}
      </span>
      {live && (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
          <Radio className="size-3.5" aria-hidden /> Updates live
        </span>
      )}
    </div>
  );
}

/** Shown without a Maps key, or when the key is rejected. */
function MapFallback({ caption, live, vehicle, className }: LiveTripMapProps) {
  if (!caption && !live) return null;
  return (
    <div className={cn("rounded-3xl bg-white ring-1 ring-slate-200/80", className)}>
      <MapCaption caption={caption} live={live} vehicle={vehicle} />
    </div>
  );
}

function RouteLine({ mapId, from, to }: { mapId: string; from: LatLng | null; to: LatLng | null }) {
  const map = useMap(mapId);
  useEffect(() => {
    if (!map || !from || !to) return;
    const line = new google.maps.Polyline({
      map,
      path: [from, to],
      strokeOpacity: 0,
      icons: [
        {
          icon: { path: "M 0,-1 0,1", strokeOpacity: 0.7, strokeColor: "#0f172a", scale: 3 },
          offset: "0",
          repeat: "14px",
        },
      ],
    });
    return () => line.setMap(null);
  }, [map, from?.lat, from?.lng, to?.lat, to?.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** Fits the view when a point appears, not on every move, so panning sticks. */
function FitBounds({ mapId, points }: { mapId: string; points: (LatLng | null)[] }) {
  const map = useMap(mapId);
  const present = points.filter((p): p is LatLng => p !== null);
  const signature = points.map((p) => (p ? 1 : 0)).join("");
  const fitted = useRef("");
  useEffect(() => {
    if (!map || present.length === 0 || fitted.current === signature) return;
    fitted.current = signature;
    if (present.length === 1) {
      map.setCenter(present[0]);
      map.setZoom(15);
      return;
    }
    const bounds = new google.maps.LatLngBounds();
    present.forEach((p) => bounds.extend(p));
    map.fitBounds(bounds, 56);
  }, [map, signature]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** Glides the marker to each new position instead of jumping. */
function useAnimatedPosition(target: LatLng | null, durationMs = 1200): LatLng | null {
  const [position, setPosition] = useState<LatLng | null>(target);
  const current = useRef<LatLng | null>(target);

  useEffect(() => {
    if (!target) {
      current.current = null;
      return;
    }
    // First fix: no animation, start from the target itself.
    const from = current.current ?? target;
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - (1 - t) ** 3;
      const next = { lat: from.lat + (target.lat - from.lat) * eased, lng: from.lng + (target.lng - from.lng) * eased };
      current.current = next;
      setPosition(next);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target?.lat, target?.lng, durationMs]); // eslint-disable-line react-hooks/exhaustive-deps

  return target ? (position ?? target) : null;
}
