"use client";

import { useCallback, useId, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { APIProvider } from "@vis.gl/react-google-maps";
import { Briefcase, Home, Loader2, MapPin } from "lucide-react";
import { addressesApi, type Address } from "@/lib/api/addresses";
import type { ParcelPlace } from "@/lib/api/parcels";
import { config } from "@/lib/config";
import { useLocation } from "@/lib/location/location-provider";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { DeviceLocationPicker } from "@/components/maps/DeviceLocationPicker";
import {
  MapPlacePicker,
  MIN_PIN_ZOOM,
  addressFor,
  type PickedLocation,
} from "@/components/maps/MapPlacePicker";

const LABEL_ICON = { HOME: Home, WORK: Briefcase, OTHER: MapPin } as const;
const LABEL_TEXT = { HOME: "Home", WORK: "Work", OTHER: "Saved place" } as const;

export const savedAddressText = (address: Address) =>
  [address.apartment, address.street].filter(Boolean).join(", ");

/** Pick a pickup or drop-off point: a saved address in one tap, or a pin on the map. */
export function PlacePickerDialog({
  open,
  title,
  initial,
  onClose,
  onPick,
}: {
  open: boolean;
  title: string;
  initial: ParcelPlace | null;
  onClose: () => void;
  onPick: (place: ParcelPlace) => void;
}) {
  const titleId = useId();
  return (
    <Dialog open={open} onClose={onClose} labelledBy={titleId} className="max-w-xl">
      {config.googleMapsApiKey ? (
        <APIProvider apiKey={config.googleMapsApiKey} region="NG" language="en">
          <PickerBody titleId={titleId} title={title} initial={initial} onClose={onClose} onPick={onPick} withMap />
        </APIProvider>
      ) : (
        <PickerBody titleId={titleId} title={title} initial={initial} onClose={onClose} onPick={onPick} withMap={false} />
      )}
    </Dialog>
  );
}

function PickerBody({
  titleId,
  title,
  initial,
  onClose,
  onPick,
  withMap,
}: {
  titleId: string;
  title: string;
  initial: ParcelPlace | null;
  onClose: () => void;
  onPick: (place: ParcelPlace) => void;
  withMap: boolean;
}) {
  const { coords } = useLocation();
  const [picked, setPicked] = useState<PickedLocation | null>(null);
  const addresses = useQuery({
    queryKey: ["addresses"],
    queryFn: ({ signal }) => addressesApi.list(signal),
  });

  const handlePick = useCallback((location: PickedLocation) => setPicked(location), []);

  const start = initial ? { lat: initial.latitude, lng: initial.longitude } : coords;
  const pinReady = picked !== null && picked.zoom >= MIN_PIN_ZOOM && !picked.resolving;
  // Rides and parcels add their points to the address list too, so the same place can appear several times.
  const saved = (addresses.data ?? []).filter(
    (address, index, list) => list.findIndex((a) => savedAddressText(a) === savedAddressText(address)) === index,
  );

  return (
    <div className="p-5 sm:p-7">
      <h2 id={titleId} className="text-xl font-bold text-ink">
        {title}
      </h2>

      {saved.length > 0 && (
        <section className="mt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Saved addresses</h3>
          <ul className="no-scrollbar -mx-5 mt-2 flex gap-2 overflow-x-auto px-5 pb-1 sm:-mx-7 sm:px-7">
            {saved.map((address) => {
              const Icon = LABEL_ICON[address.label];
              return (
                <li key={address.id} className="w-56 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onPick({
                        latitude: address.latitude,
                        longitude: address.longitude,
                        address: savedAddressText(address),
                      })
                    }
                    className="flex h-full w-full items-start gap-2.5 rounded-2xl bg-slate-50 p-3 text-left ring-1 ring-slate-200/70 transition-colors hover:bg-brand-50 hover:ring-brand-200"
                  >
                    <Icon className="mt-0.5 size-4 shrink-0 text-brand-500" aria-hidden />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-ink">{LABEL_TEXT[address.label]}</span>
                      <span className="line-clamp-2 text-xs text-slate-500">{savedAddressText(address)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-slate-400">Or pick on the map</p>
        </section>
      )}

      {withMap ? (
        <MapPlacePicker
          mapId="parcel-place-map"
          start={start}
          onChange={handlePick}
          placeholder="Search for a street, estate or landmark"
        />
      ) : (
        <DeviceLocationPicker onChange={handlePick} />
      )}

      <div className="mt-4 flex items-start gap-3 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200/70">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-500 text-white">
          <MapPin className="size-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1" aria-live="polite">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Pinned spot</p>
          {picked?.resolving ? (
            <p className="mt-0.5 flex items-center gap-2 text-sm text-slate-500">
              <Loader2 className="size-4 animate-spin" aria-hidden /> Finding the address…
            </p>
          ) : picked && pinReady ? (
            <p className="mt-0.5 text-sm font-medium text-ink">{addressFor(picked)}</p>
          ) : (
            <p className="mt-0.5 text-sm text-slate-500">
              {withMap
                ? "Search or zoom in, then drag the map so the pin is on the exact spot."
                : "Use your location to set the spot."}
            </p>
          )}
        </div>
      </div>

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button
          disabled={!pinReady}
          onClick={() =>
            picked &&
            onPick({ latitude: picked.lat, longitude: picked.lng, address: addressFor(picked) })
          }
        >
          Use this spot
        </Button>
      </div>
    </div>
  );
}
