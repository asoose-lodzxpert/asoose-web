"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { BedDouble, CalendarCheck, MapPin, SlidersHorizontal, Star } from "lucide-react";
import { staysApi, type Property } from "@/lib/api/stays";
import { toErrorMessage } from "@/lib/api/client";
import { formatNaira } from "@/lib/format";
import { useLocation } from "@/lib/location/location-provider";
import { links, routes } from "@/lib/site";
import { Button } from "@/components/ui/Button";
import { BackButton } from "@/components/ui/BackButton";
import { Container } from "@/components/ui/Container";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { Skeleton } from "@/components/ui/Skeleton";
import { StayDates } from "./StayDates";
import { propertyTypeLabel, readDates, readGuests } from "./stay-utils";

const ALL = "all";

/** Search and browse stays. Public; the search lives in the URL so it can be shared. */
export function StaysView() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const location = useLocation();

  // `?city=all` means every city; no param means the city from the header picker.
  const cityParam = params.get("city");
  const defaultCity = (location.selectedCity ?? location.detectedCity)?.id;
  const cityId = cityParam === ALL ? undefined : (cityParam ?? defaultCity);
  const dates = readDates(params);
  const guests = readGuests(params);
  const minPrice = Number(params.get("min")) || undefined;
  const maxPrice = Number(params.get("max")) || undefined;

  const [form, setForm] = useState({
    checkIn: dates.checkIn ?? "",
    checkOut: dates.checkOut ?? "",
    guests,
    min: minPrice ? String(minPrice) : "",
    max: maxPrice ? String(maxPrice) : "",
  });
  const [showFilters, setShowFilters] = useState(Boolean(minPrice || maxPrice));

  function update(next: Record<string, string | undefined>) {
    const q = new URLSearchParams(params.toString());
    Object.entries(next).forEach(([k, v]) => (v ? q.set(k, v) : q.delete(k)));
    router.replace(`${pathname}?${q.toString()}`, { scroll: false });
  }

  function search(event: React.FormEvent) {
    event.preventDefault();
    update({
      in: form.checkIn && form.checkOut ? form.checkIn : undefined,
      out: form.checkIn && form.checkOut ? form.checkOut : undefined,
      guests: form.guests > 1 ? String(form.guests) : undefined,
      min: form.min || undefined,
      max: form.max || undefined,
    });
  }

  const query = useQuery({
    queryKey: ["stays", cityId, dates.checkIn, dates.checkOut, guests, minPrice, maxPrice],
    queryFn: ({ signal }) =>
      staysApi.properties({ cityId, ...dates, guests: guests > 1 ? guests : undefined, minPrice, maxPrice }, signal),
    placeholderData: keepPreviousData,
  });
  const properties = query.data?.properties ?? [];
  const cityName = location.cities.find((c) => c.id === cityId)?.name;
  const stayQuery = { in: dates.checkIn, out: dates.checkOut, guests: guests > 1 ? guests : undefined };

  return (
    <>
      <section className="bg-gradient-to-b from-brand-50 to-canvas">
        <Container className="py-6 sm:py-10">
          <BackButton fallbackHref={routes.shop} className="mb-4" />
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                Find a place to stay{cityName ? <span className="text-brand-600"> in {cityName}</span> : null}
              </h1>
              <p className="mt-2 text-slate-600">Hotels and apartments, booked and paid for in minutes.</p>
            </div>
            <Link href={routes.stayBookings} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700">
              <CalendarCheck className="size-4" aria-hidden /> My stays
            </Link>
          </div>

          <form onSubmit={search} className="mt-6 rounded-3xl bg-white p-4 shadow-sm shadow-ink/5 ring-1 ring-slate-200/70 sm:p-5">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[220px_minmax(0,1fr)] lg:items-end">
              <label className="block min-w-0 self-start lg:mt-[2.6rem]">
                <span className="block text-sm font-medium text-slate-700">City</span>
                <select
                  value={cityId ?? ALL}
                  onChange={(e) => update({ city: e.target.value })}
                  className="mt-1.5 block h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-[15px] text-ink focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
                >
                  <option value={ALL}>All cities</option>
                  {location.cities.map((city) => (
                    <option key={city.id} value={city.id}>
                      {city.name}
                    </option>
                  ))}
                </select>
              </label>
              <StayDates
                checkIn={form.checkIn}
                checkOut={form.checkOut}
                guests={form.guests}
                onChange={(next) => setForm({ ...form, ...next })}
              />
            </div>
            {showFilters && (
              <fieldset className="mt-4 grid grid-cols-2 gap-3 sm:max-w-md">
                <legend className="mb-1.5 text-sm font-medium text-slate-700">Price per night (₦)</legend>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={form.min}
                  onChange={(e) => setForm({ ...form, min: e.target.value })}
                  placeholder="Min"
                  aria-label="Minimum price per night"
                  className="h-11 min-w-0 rounded-xl border border-slate-200 bg-white px-3 text-[15px] focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
                />
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={form.max}
                  onChange={(e) => setForm({ ...form, max: e.target.value })}
                  placeholder="Max"
                  aria-label="Maximum price per night"
                  className="h-11 min-w-0 rounded-xl border border-slate-200 bg-white px-3 text-[15px] focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
                />
              </fieldset>
            )}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowFilters((v) => !v)}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-ink"
                aria-expanded={showFilters}
              >
                <SlidersHorizontal className="size-4" aria-hidden /> {showFilters ? "Hide price filter" : "Price filter"}
              </button>
              <Button type="submit">Search stays</Button>
            </div>
          </form>
        </Container>
      </section>

      <Container className="pb-16">
        {query.isPending ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-80 w-full rounded-3xl" />
            ))}
          </div>
        ) : query.isError ? (
          <div className="py-16 text-center">
            <p className="font-semibold text-ink">Could not load stays</p>
            <p className="mt-1 text-sm text-slate-500">{toErrorMessage(query.error)}</p>
            <Button variant="secondary" className="mt-4" onClick={() => void query.refetch()}>
              Try again
            </Button>
          </div>
        ) : properties.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <span className="grid size-16 place-items-center rounded-full bg-brand-50 text-brand-600">
              <BedDouble className="size-7" aria-hidden />
            </span>
            <p className="mt-5 font-semibold text-ink">No stays found here</p>
            <p className="mt-1 text-sm text-slate-500">Try other dates, fewer guests or another city.</p>
            {cityId && (
              <Button variant="secondary" className="mt-5" onClick={() => update({ city: ALL })}>
                Search all cities
              </Button>
            )}
          </div>
        ) : (
          <>
            <p className="mb-4 text-sm text-slate-500" aria-live="polite">
              {properties.length} {properties.length === 1 ? "place" : "places"}
              {dates.checkIn ? " available for your dates" : ""}
            </p>
            <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {properties.map((property) => (
                <li key={property.id} className="min-w-0">
                  <PropertyCard property={property} href={links.stay(property.id, stayQuery)} />
                </li>
              ))}
            </ul>
          </>
        )}
      </Container>
    </>
  );
}

function PropertyCard({ property, href }: { property: Property; href: string }) {
  const prices = property.roomTypes.filter((r) => r.isActive !== false).map((r) => r.pricePerNight);
  const from = prices.length ? Math.min(...prices) : null;
  return (
    <Link
      href={href}
      className="group block overflow-hidden rounded-3xl bg-white shadow-sm shadow-ink/5 ring-1 ring-slate-200/70 transition-shadow hover:shadow-lg hover:shadow-ink/10"
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <RemoteImage
          src={property.image ?? property.images[0]}
          alt=""
          className="size-full transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-ink shadow-sm">
          {propertyTypeLabel(property.propertyType)}
        </span>
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <h2 className="line-clamp-1 font-semibold text-ink" title={property.name}>
            {property.name}
          </h2>
          {property.totalReviews > 0 && (
            <span className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-ink">
              <Star className="size-4 fill-amber-400 text-amber-400" aria-hidden />
              {property.rating.toFixed(1)}
            </span>
          )}
        </div>
        <p className="mt-1 flex items-center gap-1 text-sm text-slate-500">
          <MapPin className="size-3.5 shrink-0" aria-hidden />
          <span className="truncate">{[property.address, property.city?.name].filter(Boolean).join(", ")}</span>
        </p>
        {from !== null && (
          <p className="mt-3 text-sm text-slate-600">
            from <span className="text-base font-bold text-ink">{formatNaira(from)}</span> / night
          </p>
        )}
      </div>
    </Link>
  );
}
