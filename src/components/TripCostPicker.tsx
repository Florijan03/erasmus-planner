"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { useI18n } from "@/i18n/I18n";
import { tripsForNewCost } from "@/plan";
import styles from "./TripCostPicker.module.css";

export type PickTrip = { id: string; name: string; colour: string; startsOn: string | null; endsOn: string | null };

// Under + (and "Dodaj" on a computer): a Cost of one of the Trips, picked from
// a strip of them in their colours, the most likely first (see
// tripsForNewCost); as many as there are, scrolled sideways.
export function TripCostPicker({ trips, onPick }: { trips: PickTrip[]; onPick: () => void }) {
  const { t } = useI18n();
  // Today on this device, known only in the browser.
  const today = useSyncExternalStore(noChange, () => new Intl.DateTimeFormat("en-CA").format(new Date()), () => "");
  if (trips.length === 0) return null;
  const shown = today ? tripsForNewCost(trips, today) : trips;
  return (
    <div className={styles.card}>
      <p className={styles.head}>
        <b>{t.add.tripCost}</b>
        <small>{t.add.tripCostHint}</small>
      </p>
      <div className={styles.strip}>
        {shown.map((trip) => (
          <Link key={trip.id} href={`/trosak/novi?putovanje=${trip.id}`} className={styles.trip} onClick={onPick}>
            <span className={styles.swatch} style={{ background: trip.colour }} aria-hidden>
              <i />
            </span>
            {trip.name}
          </Link>
        ))}
      </div>
    </div>
  );
}

const noChange = () => () => {};
