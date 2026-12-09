"use client";

import { useState } from "react";
import { LocateFixed } from "lucide-react";
import { mapsApi } from "@/lib/api/addresses";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import type { PickedLocation } from "./MapPlacePicker";

/** Used when no Maps key is configured: the device location is the pin. */
export function DeviceLocationPicker({ onChange }: { onChange: (location: PickedLocation) => void }) {
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function locate() {
    if (!("geolocation" in navigator)) {
      setError("Your browser can't share its location.");
      return;
    }
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const at = { lat: coords.latitude, lng: coords.longitude, zoom: 18 };
        onChange({ ...at, address: "", resolving: true });
        const place = await mapsApi.reverseGeocode(at.lat, at.lng).catch(() => null);
        onChange({ ...at, address: place?.address ?? "", placeId: place?.placeId, resolving: false });
        setLocating(false);
      },
      () => {
        setLocating(false);
        setError("We couldn't get your location. Allow location access and try again.");
      },
      { enableHighAccuracy: true, timeout: 15_000 },
    );
  }

  return (
    <>
      <Button variant="secondary" fullWidth className="mt-4" onClick={locate} loading={locating}>
        {!locating && <LocateFixed className="size-4 text-brand-500" aria-hidden />}
        Use my current location
      </Button>
      {error && (
        <Alert tone="error" className="mt-3">
          {error}
        </Alert>
      )}
    </>
  );
}
