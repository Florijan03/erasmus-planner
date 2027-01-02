"use client";

import { useEffect, useRef, useState } from "react";
import { PinMap } from "@/components/PlaceMaps";
import { useI18n } from "@/i18n/I18n";
import { placeLabel, type Place } from "@/plan";
import { findStayPlaces } from "./actions";
import styles from "./admin.module.css";

type Step =
  | { kind: "search" }
  | { kind: "ask"; place: Place } // "Je li to Aveiro, Portugal?"
  | { kind: "byHand"; at: { lat: number; lng: number }; notFound?: boolean } // marked by hand: also when nothing is found
  | { kind: "done"; place: Place };

// Europe, for marking a city by hand when nothing was found to start from.
const EUROPE = { lat: 48.5, lng: 9 };

// The stay's city: typed, then looked up and confirmed ("Je li to Aveiro,
// Portugal?"), or marked by hand on the map. What is confirmed goes with the
// form as hidden fields; the pin can be moved to be right on the city.
export function StayPlaceField({ city, place }: { city?: string; place: Place | null }) {
  const { t } = useI18n();
  const a = t.admin;
  const [query, setQuery] = useState(city ?? "");
  const [step, setStep] = useState<Step>(place ? { kind: "done", place } : { kind: "search" });
  const [results, setResults] = useState<Place[]>([]);
  const [looking, setLooking] = useState(false);
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  // The stay isn't saved without its city confirmed (or marked by hand).
  const box = useRef<HTMLDivElement>(null);
  const [missing, setMissing] = useState(false);
  const confirmed = step.kind === "done";
  useEffect(() => {
    const form = box.current?.closest("form");
    if (!form) return;
    const check = (e: SubmitEvent) => {
      if (confirmed) return;
      e.preventDefault();
      setMissing(true);
      box.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    };
    form.addEventListener("submit", check);
    return () => form.removeEventListener("submit", check);
  }, [confirmed]);

  // What is typed is looked up a moment after typing stops.
  useEffect(() => {
    if (step.kind !== "search") return;
    const q = query.trim();
    if (q.length < 2) return;
    let gone = false;
    const id = setTimeout(async () => {
      setLooking(true);
      const found = await findStayPlaces(q).catch(() => []);
      if (gone) return;
      setResults(found);
      setLooking(false);
      // Nothing found: the city has to be marked by hand, on the map.
      if (found.length === 0) setStep({ kind: "byHand", at: EUROPE, notFound: true });
    }, 500);
    return () => {
      gone = true;
      clearTimeout(id);
    };
  }, [query, step.kind]);

  const chosen = step.kind === "done" ? step.place : null;
  return (
    <div ref={box} className={styles.cityField}>
      <label>
        {a.city}
        <input
          name="city"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setMissing(false);
            if (step.kind !== "byHand" || step.notFound) setStep({ kind: "search" });
          }}
          placeholder={a.cityPlaceholder}
          autoComplete="off"
          required
        />
      </label>

      {/* What the form sends: the confirmed place, or nothing (then the server looks the name up). */}
      {chosen && (
        <>
          <input type="hidden" name="placeName" value={chosen.name} />
          <input type="hidden" name="placeCountry" value={chosen.country ?? ""} />
          <input type="hidden" name="placeCountryCode" value={chosen.countryCode ?? ""} />
          <input type="hidden" name="placeLat" value={chosen.lat} />
          <input type="hidden" name="placeLng" value={chosen.lng} />
        </>
      )}

      {step.kind === "done" && (
        <p className={styles.cityDone}>
          <span>
            <small>{a.cityConfirmed}</small>
            {step.place.country ? placeLabel(step.place) : `${step.place.name} · ${step.place.lat.toFixed(3)}, ${step.place.lng.toFixed(3)}`}
          </span>
          <button type="button" onClick={() => setStep({ kind: "search" })}>
            {a.cityChange}
          </button>
        </p>
      )}

      {step.kind === "search" && query.trim().length >= 2 && (
        <div className={styles.cityResults}>
          {looking ? (
            <p className={styles.cityHint}>{a.citySearching}</p>
          ) : results.length === 0 ? (
            <p className={styles.cityHint}>{a.cityNone}</p>
          ) : (
            <>
              <p className={styles.cityHint}>{a.cityPick}</p>
              {results.slice(0, 5).map((r) => (
                <button key={`${r.name}-${r.lat}-${r.lng}`} type="button" onClick={() => setStep({ kind: "ask", place: r })}>
                  <b>{r.name}</b>
                  <small>{[r.region, r.country].filter(Boolean).join(", ")}</small>
                </button>
              ))}
            </>
          )}
          <button type="button" className={styles.cityByHand} onClick={() => setStep({ kind: "byHand", at: results[0] ?? EUROPE })}>
            {a.cityByHand}
          </button>
        </div>
      )}

      {step.kind === "ask" && (
        <div className={styles.cityAsk}>
          <h4>{a.cityAsk(placeLabel(step.place))}</h4>
          <p className={styles.cityHint}>{a.cityAskHint}</p>
          <div className={styles.cityMap}>
            <PinMap key={`${step.place.lat},${step.place.lng}`} start={step.place} zoom={11} onCentre={setPin} />
          </div>
          <div className={styles.cityButtons}>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setMissing(false);
                setStep({ kind: "done", place: { ...step.place, ...(pin ?? {}) } });
              }}
            >
              {a.cityYes}
            </button>
            <button type="button" className={styles.cityQuiet} onClick={() => setStep({ kind: "search" })}>
              {a.cityNo}
            </button>
          </div>
        </div>
      )}

      {step.kind === "byHand" && (
        <div className={styles.cityAsk}>
          <p className={step.notFound ? styles.cityWarn : styles.cityHint}>
            {step.notFound ? a.cityNoneByHand(query.trim()) : a.cityByHandHint}
          </p>
          <div className={styles.cityMap}>
            <PinMap start={step.at} zoom={step.at === EUROPE ? 4 : 11} onCentre={setPin} />
          </div>
          <div className={styles.cityButtons}>
            <button
              type="button"
              className="btn"
              disabled={!query.trim()}
              onClick={() => {
                const at = pin ?? step.at;
                setMissing(false);
                // The country is added on saving, from where the pin is.
                setStep({ kind: "done", place: { name: query.trim(), country: null, lat: at.lat, lng: at.lng } });
              }}
            >
              {a.cityByHandDone}
            </button>
            <button type="button" className={styles.cityQuiet} onClick={() => setStep({ kind: "search" })}>
              {a.cityNo}
            </button>
          </div>
        </div>
      )}
      {missing && !confirmed && (
        <p className={styles.cityWarn} role="alert">
          {a.cityMissing}
        </p>
      )}
    </div>
  );
}
