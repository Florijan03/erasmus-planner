"use client";

import { useState } from "react";
import {
  addMonths,
  calendarMonth,
  formatDate,
  monthName,
  pickRange,
  type DateRange,
  type IsoDate,
} from "@/plan";
import styles from "./date-range.module.css";

const WEEKDAYS = ["Pon", "Uto", "Sri", "Čet", "Pet", "Sub", "Ned"];

function nights(range: DateRange) {
  if (!range.end) return 0;
  return Math.round((Date.parse(range.end) - Date.parse(range.start)) / 86_400_000);
}

// A Trip's departure and return, picked like on a booking site: one button
// opens a calendar, the first tap is the departure, the second the return.
// Only days within the Erasmus Stay can be picked.
export function DateRangeField({
  min,
  max,
  defaultStart,
  defaultEnd,
}: {
  min: IsoDate;
  max: IsoDate;
  defaultStart?: IsoDate;
  defaultEnd?: IsoDate;
}) {
  const [range, setRange] = useState<DateRange | null>(
    defaultStart ? { start: defaultStart, end: defaultEnd ?? null } : null,
  );
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState((defaultStart ?? min).slice(0, 7));
  const weeks = calendarMonth(month, []);
  const complete = !!range?.end;

  const label = !range
    ? "Odaberi datume"
    : range.end
      ? `${formatDate(range.start)} – ${formatDate(range.end)}`
      : `${formatDate(range.start)} – odaberi povratak`;

  return (
    <div className={styles.field}>
      <span className={styles.label}>Datumi</span>
      <button
        type="button"
        className={complete ? styles.trigger : `${styles.trigger} ${styles.empty}`}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
          <rect x="3.5" y="5" width="17" height="15" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <span>{label}</span>
        {complete && <small>{nights(range!)} {nights(range!) === 1 ? "noć" : "noći"}</small>}
      </button>

      {/* What the form sends; the server checks the dates again. */}
      <input type="hidden" name="startsOn" value={complete ? range!.start : ""} />
      <input type="hidden" name="endsOn" value={complete ? range!.end! : ""} />

      {open && (
        <div className={styles.panel}>
          <div className={styles.nav}>
            <button
              type="button"
              onClick={() => setMonth(addMonths(month, -1))}
              disabled={month <= min.slice(0, 7)}
              aria-label="Prethodni mjesec"
            >
              ‹
            </button>
            <b>
              {monthName(month)} {month.slice(0, 4)}.
            </b>
            <button
              type="button"
              onClick={() => setMonth(addMonths(month, 1))}
              disabled={month >= max.slice(0, 7)}
              aria-label="Sljedeći mjesec"
            >
              ›
            </button>
          </div>
          <div className={styles.grid}>
            {WEEKDAYS.map((d, i) => (
              <span key={i} className={styles.weekday} aria-hidden>
                {d}
              </span>
            ))}
            {weeks.flatMap((week) =>
              week.days.map((day) => {
                if (!day.inMonth) return <span key={day.date} />;
                const disabled = day.date < min || day.date > max;
                const isStart = range?.start === day.date;
                const isEnd = range?.end === day.date;
                const between = !!range?.end && day.date > range.start && day.date < range.end;
                return (
                  <button
                    key={day.date}
                    type="button"
                    disabled={disabled}
                    aria-pressed={isStart || isEnd}
                    aria-label={formatDate(day.date)}
                    className={[
                      styles.day,
                      between ? styles.between : "",
                      isStart ? styles.start : "",
                      isEnd ? styles.end : "",
                    ].join(" ")}
                    onClick={() => setRange(pickRange(range, day.date))}
                  >
                    {day.day}
                  </button>
                );
              }),
            )}
          </div>
          <div className={styles.footer}>
            <span>
              {!range
                ? "Dodirni dan polaska"
                : complete
                  ? `${nights(range)} ${nights(range) === 1 ? "noć" : "noći"} · dodirni za novi odabir`
                  : "Sad dodirni dan povratka"}
            </span>
            <button type="button" className="btn" disabled={!complete} onClick={() => setOpen(false)}>
              Gotovo
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
