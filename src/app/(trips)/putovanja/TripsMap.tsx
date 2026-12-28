"use client";

import Link from "next/link";
import { useLayoutEffect, useState } from "react";
import { Sheet, useOpenTrip } from "@/components/CostSheet";
import { TripMap, type MapPlace, type MapTrip } from "@/components/TripMap";
import { useI18n } from "@/i18n/I18n";
import styles from "./tripsMap.module.css";

// The map in Putovanja: every Trip with a place, home in the Erasmus Stay's
// city. Over the whole screen, a Trip opens its sheet and any other city
// offers a new Trip there.
export function TripsMap({
  trips,
  list,
  home,
}: {
  trips: MapTrip[];
  list: { id: string; name: string; colour: string; dates: string; total: string; placed: boolean }[]; // every Trip
  home: MapPlace | null;
}) {
  const { t } = useI18n();
  const m = t.map;
  const openTrip = useOpenTrip();
  const [place, setPlace] = useState<MapPlace | null>(null);
  useLayoutEffect(() => () => setPlace(null), []);
  const newTrip = (p: MapPlace) =>
    `/putovanje/novo?${new URLSearchParams({ mjesto: p.name, lat: p.lat.toFixed(5), lng: p.lng.toFixed(5) })}`;

  return (
    <>
      <div className={styles.map}>
        {/* Built again when a Trip or its place changes, so a new one shows at once. */}
        <TripMap
          key={JSON.stringify([trips, home])}
          trips={trips}
          home={home}
          hint={m.hint}
          onTrip={openTrip}
          onPlace={setPlace}
        />
      </div>
      <p className={styles.note}>{trips.length === 0 ? m.empty : m.placeHint}</p>

      {/* Every Trip under the map, in its colour; a Trip not on the map yet
          offers adding its place (its screen asks). */}
      {list.length > 0 && (
        <ul className={styles.list}>
          {list.map((trip) => (
            <li key={trip.id}>
              <button type="button" onClick={() => openTrip(trip.id)}>
                <i style={{ backgroundColor: trip.colour }} aria-hidden />
                <span>
                  {trip.name}
                  <small>{trip.dates}</small>
                </span>
                <b className="num">{trip.total}</b>
              </button>
              {!trip.placed && (
                <Link href={`/putovanje/${trip.id}`} className={styles.addPlace}>
                  {m.noPlace} · {m.addPlace} ›
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}

      {place && (
        <Sheet label={place.name} onClose={() => setPlace(null)}>
          <h2 className={styles.placeName}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z" />
              <circle cx="12" cy="10" r="2.2" />
            </svg>
            {place.name}
          </h2>
          <p className={styles.note}>{m.newTripHere(place.name)}</p>
          <Link href={newTrip(place)} className={styles.addTrip} onClick={() => setPlace(null)}>
            {m.addTrip}
          </Link>
        </Sheet>
      )}
    </>
  );
}
