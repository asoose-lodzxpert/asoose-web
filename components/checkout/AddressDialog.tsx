"use client";

import { useCallback, useState } from "react";
import { APIProvider } from "@vis.gl/react-google-maps";
import { Loader2, MapPin } from "lucide-react";
import { addressesApi, type Address, type AddressLabel } from "@/lib/api/addresses";
import { toErrorMessage } from "@/lib/api/client";
import { config } from "@/lib/config";
import { useLocation } from "@/lib/location/location-provider";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { TextField } from "@/components/ui/TextField";
import { DeviceLocationPicker } from "@/components/maps/DeviceLocationPicker";
import { MapPlacePicker, MIN_PIN_ZOOM, addressFor, type PickedLocation } from "@/components/maps/MapPlacePicker";

export type { PickedLocation };

const LABELS: { value: AddressLabel; label: string }[] = [
  { value: "HOME", label: "Home" },
  { value: "WORK", label: "Work" },
  { value: "OTHER", label: "Other" },
];

export function AddressDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (address: Address) => void;
}) {
  return (
    <Dialog open={open} onClose={onClose} labelledBy="address-dialog-title" className="max-w-xl">
      {/* Dialog renders children only while open, so the Maps script loads on first use. */}
      {config.googleMapsApiKey ? (
        <APIProvider apiKey={config.googleMapsApiKey} region="NG" language="en">
          <AddressForm onClose={onClose} onCreated={onCreated} withMap />
        </APIProvider>
      ) : (
        <AddressForm onClose={onClose} onCreated={onCreated} withMap={false} />
      )}
    </Dialog>
  );
}

function AddressForm({
  onClose,
  onCreated,
  withMap,
}: {
  onClose: () => void;
  onCreated: (address: Address) => void;
  withMap: boolean;
}) {
  const { coords } = useLocation();
  const [picked, setPicked] = useState<PickedLocation | null>(null);
  const [instructions, setInstructions] = useState("");
  const [label, setLabel] = useState<AddressLabel>("HOME");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handlePick = useCallback((location: PickedLocation) => {
    setPicked(location);
    setError(null);
  }, []);

  const pinReady = picked !== null && picked.zoom >= MIN_PIN_ZOOM;
  const canSave = pinReady && !picked.resolving;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!picked || !pinReady) {
      setError("Search for your street or use your location, then drag the map so the pin is on your door.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const address = await addressesApi.create({
        label,
        latitude: picked.lat,
        longitude: picked.lng,
        street: addressFor(picked),
        instructions: instructions.trim() || undefined,
        placeId: picked.placeId,
      });
      onCreated(address);
    } catch (err) {
      setError(toErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="p-5 sm:p-7" noValidate>
      <h2 id="address-dialog-title" className="text-xl font-bold text-ink">
        Add a delivery address
      </h2>

      {withMap ? (
        <MapPlacePicker mapId="address-map" start={coords} onChange={handlePick} />
      ) : (
        <DeviceLocationPicker onChange={handlePick} />
      )}

      {/* What the rider will see. */}
      <div className="mt-4 flex items-start gap-3 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200/70">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-500 text-white">
          <MapPin className="size-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1" aria-live="polite">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Deliver to</p>
          {picked?.resolving ? (
            <p className="mt-0.5 flex items-center gap-2 text-sm text-slate-500">
              <Loader2 className="size-4 animate-spin" aria-hidden /> Finding the address…
            </p>
          ) : pinReady ? (
            <p className="mt-0.5 text-sm font-medium text-ink">{addressFor(picked)}</p>
          ) : (
            <p className="mt-0.5 text-sm text-slate-500">
              {withMap
                ? "Search or use your location, then drag the map so the pin is on your door."
                : "Use your location to set the delivery spot."}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 space-y-4">
        <TextField
          label="Instructions for the rider"
          value={instructions}
          onChange={(event) => setInstructions(event.target.value)}
          placeholder="Optional, e.g. blue gate, call when you arrive"
        />

        <fieldset>
          <legend className="text-sm font-medium text-ink">Save as</legend>
          <div className="mt-2 flex gap-2">
            {LABELS.map((option) => (
              <label
                key={option.value}
                className={cn(
                  "cursor-pointer rounded-full px-4 py-2 text-sm font-medium ring-1 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand-500",
                  label === option.value
                    ? "bg-ink text-white ring-ink"
                    : "bg-white text-slate-700 ring-slate-200 hover:bg-slate-50",
                )}
              >
                <input
                  type="radio"
                  name="label"
                  value={option.value}
                  checked={label === option.value}
                  onChange={() => setLabel(option.value)}
                  className="sr-only"
                />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      {error && (
        <Alert tone="error" className="mt-5">
          {error}
        </Alert>
      )}

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={saving} disabled={!canSave}>
          Save address
        </Button>
      </div>
    </form>
  );
}
