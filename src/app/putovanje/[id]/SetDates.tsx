"use client";

import { useActionState, useLayoutEffect, useState } from "react";
import { Sheet } from "@/components/CostSheet";
import { CalendarIcon } from "@/components/Icons";
import { useI18n } from "@/i18n/I18n";
import type { IsoDate } from "@/plan";
import { setTripDates, type DatesState } from "../actions";
import { DateRangeField, type OtherTrip } from "../DateRangeField";
import styles from "../trip.module.css";

// A Trip without dates: "Odredi datume" opens the calendar in a sheet from
// the bottom, with the other Trips on it, and saves just the dates.
export function SetDates({
  tripId,
  min,
  max,
  otherTrips,
}: {
  tripId: string;
  min: IsoDate;
  max: IsoDate;
  otherTrips: OtherTrip[];
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState(false);
  const [state, save, saving] = useActionState<DatesState, FormData>(setTripDates, {});

  // Closed again when Next.js hides the page.
  useLayoutEffect(() => () => setOpen(false), []);

  function close() {
    setOpen(false);
    setPicked(false);
  }

  return (
    <>
      <p className={`${styles.when} ${styles.noDates}`}>
        <CalendarIcon size={16} />
        <span>{t.trip.noDatesTitle}</span>
        <button type="button" onClick={() => setOpen(true)}>
          {t.trip.setDates}
        </button>
      </p>
      {open && (
        <Sheet label={t.trip.setDates} onClose={close}>
          <h2 className={styles.sheetTitle}>{t.trip.setDates}</h2>
          <form action={save} className={styles.datesForm}>
            <input type="hidden" name="tripId" value={tripId} />
            <DateRangeField min={min} max={max} otherTrips={otherTrips} inline onPicked={setPicked} />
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
