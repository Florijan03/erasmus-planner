"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useState } from "react";
import { useI18n } from "@/i18n/I18n";
import { useDragToClose } from "./useDragToClose";
import styles from "./AddSheet.module.css";

type TripLink = { id: string; name: string };

const ICONS = {
  stay: "M4 11l8-7 8 7M6 10v10h12V10",
  trip: "M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4zM14 7v10",
  newTrip: "M12 5v14M5 12h14",
};

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

// The blue +: a small sheet from the bottom asks what to add, a cost of the
// stay, a Trip's cost (then which Trip) or a new Trip, so it works the same
// on every screen and never opens the wrong form.
export function AddSheet({ trips }: { trips: TripLink[] }) {
  const { t } = useI18n();
  const a = t.add;
  const [open, setOpen] = useState(false);
  const [pickTrip, setPickTrip] = useState(false);

  // Closed again when Next.js hides the page, and on Escape.
  useLayoutEffect(() => () => setOpen(false), []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  function close() {
    setOpen(false);
    setPickTrip(false);
  }
  const dragHandle = useDragToClose(close);

  return (
    <>
      <button type="button" className="add-cost" aria-label={a.open} aria-expanded={open} onClick={() => setOpen(true)}>
        +
      </button>
      {open && (
        <>
          <button type="button" className={styles.backdrop} aria-label={a.close} tabIndex={-1} onClick={close} />
          <div className={styles.sheet} role="dialog" aria-modal="true" aria-label={a.title}>
            {/* Pulled down by the handle, the sheet closes. */}
            <span className={styles.handle} {...dragHandle}>
              <span className={styles.grab} aria-hidden />
            </span>
            {!pickTrip ? (
              <>
                <h2>{a.title}</h2>
                <Link href="/trosak/novi" className={styles.choice} onClick={close}>
                  <span className={styles.icon}><Icon d={ICONS.stay} /></span>
                  <span>
                    <b>{a.stayCost}</b>
                    <small>{a.stayCostHint}</small>
                  </span>
                </Link>
                {trips.length === 1 ? (
                  <Link href={`/trosak/novi?putovanje=${trips[0].id}`} className={styles.choice} onClick={close}>
                    <span className={`${styles.icon} ${styles.orange}`}><Icon d={ICONS.trip} /></span>
                    <span>
                      <b>{a.tripCost}</b>
                      <small>{trips[0].name}</small>
                    </span>
                  </Link>
                ) : (
                  <button
                    type="button"
                    className={styles.choice}
                    disabled={trips.length === 0}
                    onClick={() => setPickTrip(true)}
                  >
                    <span className={`${styles.icon} ${styles.orange}`}><Icon d={ICONS.trip} /></span>
                    <span>
                      <b>{a.tripCost}</b>
                      <small>{trips.length ? trips.map((trip) => trip.name).join(" · ") : a.noTrips}</small>
                    </span>
                  </button>
                )}
                <Link href="/putovanje/novo" className={styles.choice} onClick={close}>
                  <span className={`${styles.icon} ${styles.dashed}`}><Icon d={ICONS.newTrip} /></span>
                  <span>
                    <b>{a.newTrip}</b>
                    <small>{a.newTripHint}</small>
                  </span>
                </Link>
              </>
            ) : (
              <>
                <button type="button" className={styles.back} onClick={() => setPickTrip(false)}>
                  ‹ {a.back}
                </button>
                <h2>{a.whichTrip}</h2>
                {trips.map((trip) => (
                  <Link key={trip.id} href={`/trosak/novi?putovanje=${trip.id}`} className={styles.choice} onClick={close}>
                    <span className={`${styles.icon} ${styles.orange}`}><Icon d={ICONS.trip} /></span>
                    <span>
                      <b>{trip.name}</b>
                    </span>
                  </Link>
                ))}
              </>
            )}
          </div>
        </>
      )}
    </>
  );
}
