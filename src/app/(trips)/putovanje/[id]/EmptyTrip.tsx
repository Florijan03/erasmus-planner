"use client";

import { useState } from "react";
import type { MapPlace } from "@/components/TripMap";
import { useI18n } from "@/i18n/I18n";
import type { Place } from "@/plan";
import { PlaceQuestion } from "../PlaceQuestion";
import styles from "../trip.module.css";
import { useTripCost } from "./TripCost";

// Asks the plan to open its form for a new item (see TripTabs).
export const ADD_TO_PLAN = "plan:add";

// A Trip with nothing yet: three ways to start, gone as soon as something is
// added. "Gdje je putovanje?" only while it has no place.
export function EmptyTrip({
  place,
}: {
  place: { tripId: string; tripName: string; suggestions: Place[]; home: MapPlace | null; colour: string } | null;
}) {
  const { t } = useI18n();
  const e = t.trip.start;
  const { open } = useTripCost();
  const [asking, setAsking] = useState(false);
  const steps = [
    { icon: "€", title: e.cost, hint: e.costHint, run: () => open() },
    { icon: "+", title: e.plan, hint: e.planHint, run: () => window.dispatchEvent(new Event(ADD_TO_PLAN)) },
    ...(place ? [{ icon: "⌖", title: e.place, hint: e.placeHint, run: () => setAsking(true) }] : []),
  ];
  return (
    <div className={styles.start}>
      <h2>{e.title}</h2>
      <p>{e.lede}</p>
      <ul>
        {steps.map((step, i) => (
          <li key={step.title}>
            <button type="button" onClick={step.run}>
              <span className={i === 0 ? `${styles.startIcon} ${styles.startFirst}` : styles.startIcon} aria-hidden>
                {step.icon}
              </span>
              <span>
                <b>{step.title}</b>
                <small>{step.hint}</small>
              </span>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="m9 6 6 6-6 6" />
              </svg>
            </button>
          </li>
        ))}
      </ul>
      {place && <PlaceQuestion {...place} open={asking} onClose={() => setAsking(false)} startWithSearch />}
    </div>
  );
}
