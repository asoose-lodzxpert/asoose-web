"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ArrowLeft, Check, Clock, MapPin, Minus, Plus, Star, Users } from "lucide-react";
import { ApiError } from "@/lib/api/client";
import { staysApi, type RoomType } from "@/lib/api/stays";
import { formatNaira } from "@/lib/format";
import { routes } from "@/lib/site";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { PageSpinner } from "@/components/ui/Spinner";
import { NotFoundState } from "@/components/shop/NotFoundState";
import { LiveTripMap } from "@/components/maps/LiveTripMap";
import { StayDates } from "./StayDates";
import { nightsBetween, propertyTypeLabel, readDates, readGuests } from "./stay-utils";

export function checkoutHref(q: { room: string; checkIn: string; checkOut: string; guests: number; units: number }) {
  const params = new URLSearchParams({
    room: q.room,
    in: q.checkIn,
    out: q.checkOut,
    guests: String(q.guests),
    units: String(q.units),
  });
  return `/stay/checkout/?${params.toString()}`;
}

/** One property. Public; choosing a room goes to checkout, which needs sign-in. */
export function StayDetailView() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const id = params.get("id");
  const dates = readDates(params);
  const guestsParam = readGuests(params);

  const [form, setForm] = useState({ checkIn: dates.checkIn ?? "", checkOut: dates.checkOut ?? "", guests: guestsParam });
  const [photo, setPhoto] = useState(0);
  const [units, setUnits] = useState<Record<string, number>>({});
  const [hint, setHint] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["stay", id, dates.checkIn, dates.checkOut],
    queryFn: ({ signal }) => staysApi.property(id!, dates, signal),
    enabled: Boolean(id),
    placeholderData: keepPreviousData,
  });

  if (!id || (query.error instanceof ApiError && [400, 404].includes(query.error.status))) {
    return <NotFoundState title="Stay not found" description="It may no longer be listed. Browse other places to stay." />;
  }
  if (query.isPending || !query.data) return <PageSpinner />;

  const property = query.data;
  const photos = [property.image, ...property.images].filter((src, i, all): src is string => Boolean(src) && all.indexOf(src) === i);
  const datesChosen = Boolean(dates.checkIn && dates.checkOut);
  const nights = datesChosen ? nightsBetween(dates.checkIn!, dates.checkOut!) : 0;
  const rooms = property.roomTypes.filter((r) => r.isActive !== false);

  function applyDates(next: { checkIn: string; checkOut: string; guests: number }) {
    setForm(next);
    setHint(null);
    if (!next.checkIn || !next.checkOut) return;
    const q = new URLSearchParams(params.toString());
    q.set("in", next.checkIn);
    q.set("out", next.checkOut);
    q.set("guests", String(next.guests));
    router.replace(`${pathname}?${q.toString()}`, { scroll: false });
  }

  function choose(room: RoomType) {
    if (!datesChosen) {
      setHint("Choose your check-in and check-out dates first.");
      document.getElementById("stay-dates")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const count = units[room.id] ?? 1;
    router.push(checkoutHref({ room: room.id, checkIn: dates.checkIn!, checkOut: dates.checkOut!, guests: form.guests, units: count }));
  }

  return (
    <Container className="py-6 sm:py-10">
      <title>{`${property.name} · Asoose stays`}</title>
      <Link href={routes.stays} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> All stays
      </Link>

      {/* Gallery */}
      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <RemoteImage src={photos[photo]} alt={property.name} eager className="aspect-[16/10] w-full rounded-3xl" />
        {photos.length > 1 && (
          <ul className="no-scrollbar flex gap-3 overflow-x-auto md:grid md:grid-cols-2 md:content-start md:overflow-visible">
            {photos.slice(0, 6).map((src, i) => (
              <li key={src} className="w-28 shrink-0 md:w-auto">
                <button
                  type="button"
                  onClick={() => setPhoto(i)}
                  aria-label={`Show photo ${i + 1}`}
                  aria-pressed={i === photo}
                  className={cn("block w-full overflow-hidden rounded-2xl ring-2", i === photo ? "ring-brand-500" : "ring-transparent")}
                >
                  <RemoteImage src={src} alt="" className="aspect-[4/3] w-full" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div className="min-w-0 space-y-8">
          <header>
            <p className="text-sm font-semibold text-brand-600">{propertyTypeLabel(property.propertyType)}</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">{property.name}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-4 shrink-0 text-slate-400" aria-hidden />
                {[property.address, property.city?.name].filter(Boolean).join(", ")}
              </span>
              {property.totalReviews > 0 && (
                <span className="inline-flex items-center gap-1">
                  <Star className="size-4 fill-amber-400 text-amber-400" aria-hidden />
                  {property.rating.toFixed(1)} ({property.totalReviews})
                </span>
              )}
            </p>
            {property.description && <p className="mt-4 leading-relaxed text-slate-700">{property.description}</p>}
          </header>

          {(property.checkInTime || property.checkOutTime) && (
            <div className="flex flex-wrap gap-6 text-sm">
              {property.checkInTime && (
                <p className="inline-flex items-center gap-2 text-slate-600">
                  <Clock className="size-4 text-slate-400" aria-hidden /> Check-in from <strong className="text-ink">{property.checkInTime}</strong>
                </p>
              )}
              {property.checkOutTime && (
                <p className="inline-flex items-center gap-2 text-slate-600">
                  <Clock className="size-4 text-slate-400" aria-hidden /> Check-out by <strong className="text-ink">{property.checkOutTime}</strong>
                </p>
              )}
            </div>
          )}

          {property.amenities.length > 0 && (
            <section>
              <h2 className="font-bold text-ink">What&apos;s included</h2>
              <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {property.amenities.map((amenity) => (
                  <li key={amenity} className="flex items-center gap-2 text-sm text-slate-700">
                    <Check className="size-4 shrink-0 text-emerald-600" aria-hidden /> {amenity}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <h2 className="font-bold text-ink">Rooms</h2>
            {rooms.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No rooms are listed yet.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {rooms.map((room) => {
                  const left = room.availableUnits;
                  const soldOut = datesChosen && left !== undefined && left < 1;
                  const tooSmall = form.guests > room.maxGuests * (units[room.id] ?? 1);
                  const count = units[room.id] ?? 1;
                  const maxUnits = Math.max(1, Math.min(left ?? room.quantity, 10));
                  return (
                    <li key={room.id} className="flex flex-col gap-4 rounded-3xl bg-white p-4 ring-1 ring-slate-200/80 sm:flex-row">
                      <RemoteImage src={room.image ?? room.images[0]} alt="" className="aspect-[4/3] w-full shrink-0 rounded-2xl sm:w-40" />
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-ink">{room.name}</h3>
                        {room.description && <p className="mt-0.5 line-clamp-2 text-sm text-slate-500">{room.description}</p>}
                        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
                          <span className="inline-flex items-center gap-1">
                            <Users className="size-4 text-slate-400" aria-hidden /> Up to {room.maxGuests}
                          </span>
                          {datesChosen && left !== undefined && (
                            <span className={cn("font-medium", left < 1 ? "text-red-600" : left <= 3 ? "text-amber-700" : "text-emerald-700")}>
                              {left < 1 ? "Sold out for your dates" : `${left} left for your dates`}
                            </span>
                          )}
                        </p>
                        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
                          <p className="text-sm text-slate-600">
                            <span className="text-lg font-bold text-ink">{formatNaira(room.pricePerNight)}</span> / night
                            {nights > 0 && (
                              <span className="block text-xs text-slate-500">
                                {formatNaira(room.pricePerNight * nights * count)} for {nights} {nights === 1 ? "night" : "nights"}
                                {count > 1 ? `, ${count} rooms` : ""}
                              </span>
                            )}
                          </p>
                          <div className="flex items-center gap-2">
                            {maxUnits > 1 && !soldOut && (
                              <div className="flex items-center gap-1 rounded-full ring-1 ring-slate-200" aria-label={`Rooms of ${room.name}`}>
                                <button
                                  type="button"
                                  aria-label="Fewer rooms"
                                  disabled={count <= 1}
                                  onClick={() => setUnits({ ...units, [room.id]: count - 1 })}
                                  className="grid size-8 place-items-center rounded-full text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                                >
                                  <Minus className="size-3.5" />
                                </button>
                                <span className="w-5 text-center text-sm font-semibold">{count}</span>
                                <button
                                  type="button"
                                  aria-label="More rooms"
                                  disabled={count >= maxUnits}
                                  onClick={() => setUnits({ ...units, [room.id]: count + 1 })}
                                  className="grid size-8 place-items-center rounded-full text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                                >
                                  <Plus className="size-3.5" />
                                </button>
                              </div>
                            )}
                            <Button size="sm" onClick={() => choose(room)} disabled={soldOut || tooSmall}>
                              {soldOut ? "Sold out" : "Choose"}
                            </Button>
                          </div>
                        </div>
                        {tooSmall && !soldOut && (
                          <p className="mt-2 text-xs font-medium text-amber-700">
                            Too many guests for {count === 1 ? "one room" : `${count} rooms`}. Add a room or pick a bigger one.
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {property.lat !== null && property.lng !== null && (
            <section>
              <h2 className="mb-3 font-bold text-ink">Location</h2>
              <LiveTripMap id="stay-map" pickup={null} dropoff={{ lat: property.lat, lng: property.lng }} vehicle={null} />
            </section>
          )}
        </div>

        <aside id="stay-dates" className="rounded-3xl bg-white p-5 ring-1 ring-slate-200/80 sm:p-6 lg:sticky lg:top-24">
          <h2 className="mb-4 font-bold text-ink">When are you staying?</h2>
          <StayDates checkIn={form.checkIn} checkOut={form.checkOut} guests={form.guests} onChange={applyDates} compact />
          {hint && (
            <Alert tone="info" className="mt-4">
              {hint}
            </Alert>
          )}
          {datesChosen && query.isFetching && <p className="mt-3 text-xs text-slate-400">Checking availability…</p>}
          {!datesChosen && <p className="mt-4 text-sm text-slate-500">Choose dates to see which rooms are free.</p>}
        </aside>
      </div>
    </Container>
  );
}
