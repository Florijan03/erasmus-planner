"use client";

import { useActionState, useLayoutEffect, useState } from "react";
import { Sheet } from "@/components/CostSheet";
import { CalendarIcon } from "@/components/Icons";
import { useI18n } from "@/i18n/I18n";
import { itemsOutside, tripDayCount, type IsoDate, type PlanItem } from "@/plan";
import { setTripDates, type DatesState } from "../actions";
import { DateRangeField, type OtherTrip } from "../DateRangeField";
import styles from "../trip.module.css";
import { keepOnFailure, sendKeeping } from "@/components/keepOnFailure";

// A Trip without dates: "Odredi datume" opens the calendar in a sheet from
// the bottom, with the other Trips on it, and saves just the dates. Dates
// shorter than the plan say first what happens to the days that are gone.
export function SetDates({
  tripId,
  min,
  max,
  otherTrips,
  dayCount,
  items,
}: {
  tripId: string;
  dayCount: number; // the days the plan has now
  items: Pick<PlanItem, "name" | "day">[];
  min: IsoDate;
  max: IsoDate;
  otherTrips: OtherTrip[];
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<{ start: IsoDate; end: IsoDate } | null>(null);
  const days = picked ? tripDayCount({ startsOn: picked.start, endsOn: picked.end }) : dayCount;
  const gone = Array.from({ length: Math.max(0, dayCount - days) }, (_, i) => days + i + 1);
  const shorter = gone.length > 0 ? t.dates.shorter(dayCount, gone, itemsOutside(items, days).map((i) => i.name)) : null;
  const [state, save, saving] = useActionState<DatesState, FormData>(keepOnFailure(setTripDates, { error: "spremanje" } as DatesState), {});

  // Closed again when Next.js hides the page.
  useLayoutEffect(() => () => setOpen(false), []);

  function close() {
    setOpen(false);
    setPicked(null);
  }

  return (
    <>
      <p className={`${styles.when} ${styles.noDates}`}>
        <CalendarIcon size={16} />
        <span>
          {t.trip.noDatesTitle} · {t.dates.dayCount(dayCount)}
        </span>
        <button type="button" onClick={() => setOpen(true)}>
          {t.trip.setDates}
        </button>
      </p>
      {open && (
        <Sheet label={t.trip.setDates} onClose={close}>
          <h2 className={styles.sheetTitle}>{t.trip.setDates}</h2>
          <form onSubmit={sendKeeping(save)} className={styles.datesForm}>
            <input type="hidden" name="tripId" value={tripId} />
            <DateRangeField min={min} max={max} otherTrips={otherTrips} inline onPicked={setPicked} />
            {shorter && (
              <p className={styles.shorter} role="status">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 11v5M12 8v.01" />
                </svg>
                <span>
                  {shorter[0]}
                  <b>{shorter[1]}</b>
                  {shorter[2]}
                </span>
              </p>
            )}
            {state.error && (
              <p className={styles.datesError} role="alert">
                {t.trip.errors[state.error] ?? t.trip.errors.spremanje}
              </p>
            )}
            <button type="submit" className="btn" disabled={!picked || saving}>
              {saving ? t.trip.saving : t.trip.save}
            </button>
          </form>
        </Sheet>
      )}
    </>
  );
}
