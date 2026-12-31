"use client";

import { SearchField } from "@/components/SearchField";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useState, useTransition } from "react";
import { Sheet } from "@/components/CostSheet";
import { TripMap, type MapPlace } from "@/components/TripMap";
import { useI18n } from "@/i18n/I18n";
import { placeLabel, type Place } from "@/plan";
import { findPlaces, saveTripPlace } from "./placeActions";
import styles from "./place.module.css";

// Asks where the Trip goes as soon as its screen opens, while it has no
// place; until answered it asks again each time the Trip is opened. Not when
// the Trip was opened for the Student (`quiet`: Putovanja on a computer
// opening the next Trip), so nothing pops up unasked.
export function AskForPlace({
  quiet = false,
  ...props
}: Omit<React.ComponentProps<typeof PlaceQuestion>, "open" | "onClose"> & { quiet?: boolean }) {
  const [open, setOpen] = useState(!quiet);
  return <PlaceQuestion {...props} open={open} onClose={() => setOpen(false)} />;
}

// Where a Trip goes. Asked once when the Trip has no place yet: "Is that
// Lisabon, Portugal?" with the best match on a small map; otherwise the
// Student types the place and picks it, or chooses "no place".
export function PlaceQuestion({
  tripId,
  tripName,
  suggestions,
  home,
  colour,
  open,
  onClose,
  startWithSearch = false,
}: {
  tripId: string;
  tripName: string;
  suggestions: Place[]; // found by the Trip's name
  home: MapPlace | null;
  colour: string;
  open: boolean;
  onClose: () => void;
  startWithSearch?: boolean;
}) {
  const { t } = useI18n();
  const p = t.place;
  const router = useRouter();
  const best = suggestions[0];
  const [searching, setSearching] = useState(startWithSearch || !best);
  const [query, setQuery] = useState(tripName);
  const [results, setResults] = useState<Place[]>(suggestions);
  const [picked, setPicked] = useState<Place | null>(null);
  const [looking, setLooking] = useState(false);
  const [failed, setFailed] = useState(false);
  const [saving, startSaving] = useTransition();

  // Results follow the typing, a moment after it stops, those near the stay first.
  const homeLat = home?.lat;
  const homeLng = home?.lng;
  useEffect(() => {
    if (!searching) return;
    const q = query.trim();
    if (q.length < 2) return;
    const id = setTimeout(async () => {
      setLooking(true);
      const found = await findPlaces(q, homeLat === undefined || homeLng === undefined ? null : { lat: homeLat, lng: homeLng });
      setResults(found);
      setPicked(null);
      setLooking(false);
    }, 450);
    return () => clearTimeout(id);
  }, [query, searching, homeLat, homeLng]);

  function save(place: Place | null) {
    setFailed(false);
    startSaving(async () => {
      if (await saveTripPlace(tripId, place)) {
        onClose();
        router.refresh();
      } else setFailed(true);
    });
  }

  if (!open) return null;
  return (
    <Sheet label={searching ? p.where : p.ask(placeLabel(best))} onClose={onClose}>
      {!searching && best ? (
        <>
          <h2 className={styles.title}>{p.ask(placeLabel(best))}</h2>
          <p className={styles.hint}>{p.askHint(tripName)}</p>
          <div className={styles.mini}>
            <TripMap
              trips={[{ id: "place", name: best.name, lat: best.lat, lng: best.lng, colour }]}
              home={home}
              height={150}
              expandable={false}
            />
          </div>
          <div className={styles.actions}>
            <button type="button" className={styles.primary} disabled={saving} onClick={() => save(best)}>
              {p.yes}
            </button>
            <button type="button" onClick={() => setSearching(true)}>
              {p.no}
            </button>
            <button type="button" disabled={saving} onClick={() => save(null)}>
              {p.none}
            </button>
          </div>
        </>
      ) : (
        <>
          <h2 className={styles.title}>{p.where}</h2>
          <SearchField
            type="search"
            value={query}
            onValue={setQuery}
            placeholder={p.search}
            aria-label={p.search}
            autoComplete="off"
            className={styles.search}
          />
          {looking ? (
            <p className={styles.hint}>{p.searching}</p>
          ) : results.length === 0 ? (
            <p className={styles.hint}>{p.noResults}</p>
          ) : (
            <ul className={styles.results} role="listbox" aria-label={p.where}>
              {results.map((place) => {
                const on = picked === place;
                return (
                  <li key={`${place.name}-${place.lat}-${place.lng}`}>
                    <button type="button" role="option" aria-selected={on} onClick={() => setPicked(place)}>
                      <span>
                        {place.name}
                        <small>{[place.region, place.country].filter(Boolean).join(", ")}</small>
                      </span>
                      {on && <b aria-hidden>✓</b>}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <div className={styles.actions}>
            <button type="button" className={styles.primary} disabled={!picked || saving} onClick={() => save(picked)}>
              {p.save}
            </button>
            <button type="button" className={styles.wide} disabled={saving} onClick={() => save(null)}>
              {p.none}
            </button>
          </div>
        </>
      )}
      {failed && (
        <p className={styles.error} role="alert">
          {p.failed}
        </p>
      )}
    </Sheet>
  );
}

// "Mjesto: Lisabon, Portugal · Promijeni" on the Trip's edit screen.
export function PlaceRow({
  tripId,
  tripName,
  label,
  home,
  colour,
}: {
  tripId: string;
  tripName: string;
  label: string | null; // the place, or null when there is none
  home: MapPlace | null;
  colour: string;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => () => setOpen(false), []);
  return (
    <div className={styles.row}>
      <span>
        <small>{t.place.label}</small>
        {label ?? t.place.unknown}
      </span>
      <button type="button" onClick={() => setOpen(true)}>
        {t.place.change}
      </button>
      <PlaceQuestion
        tripId={tripId}
        tripName={label?.split(",")[0] ?? tripName}
        suggestions={[]}
        home={home}
        colour={colour}
        open={open}
        onClose={() => setOpen(false)}
        startWithSearch
      />
    </div>
  );
}
