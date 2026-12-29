"use client";

import { useState } from "react";
import {
  addMonths,
  calendarMonth,
  formatDate,
  MAX_PLAN_DAYS,
  monthName,
  overlappingTrips,
  pickRange,
  tripsOnDay,
  type DateRange,
  type IsoDate,
} from "@/plan";
import { useI18n } from "@/i18n/I18n";
import styles from "./date-range.module.css";

function nights(range: DateRange) {
  if (!range.end) return 0;
  return Math.round((Date.parse(range.end) - Date.parse(range.start)) / 86_400_000);
}

// A Trip's departure and return, picked like on a booking site: one button
// opens a calendar, the first tap is the departure, the second the return.
// Only days within the Erasmus Stay can be picked. The other Trips show on
// the calendar in their colours, and picked dates that overlap one say so.
export type OtherTrip = { id: string; name: string; startsOn: IsoDate; endsOn: IsoDate; colour: string };

export function DateRangeField({
  min,
  max,
  defaultStart,
  defaultEnd,
  defaultLater = false,
  defaultDayCount,
  otherTrips = [],
  inline = false,
  onPicked,
}: {
  min: IsoDate;
  max: IsoDate;
  defaultStart?: IsoDate;
  defaultEnd?: IsoDate;
  defaultLater?: boolean; // a Trip saved without dates
  defaultDayCount?: number; // how many days it is planned for, without dates
  otherTrips?: OtherTrip[];
  inline?: boolean; // only the calendar, always open (in the "Odredi datume" sheet)
  onPicked?: (range: { start: IsoDate; end: IsoDate } | null) => void; // told when both dates are picked, or no longer
}) {
  const { lang, t } = useI18n();
  const d = t.dates;
  const [range, setRange] = useState<DateRange | null>(
    defaultStart ? { start: defaultStart, end: defaultEnd ?? null } : null,
  );
  const [open, setOpen] = useState(inline);
  // "Datume određujem kasnije": the Trip is saved without dates.
  const [later, setLater] = useState(defaultLater);
  const [dayCount, setDayCount] = useState(defaultDayCount ?? 3);
  const [month, setMonth] = useState((defaultStart ?? min).slice(0, 7));
  const weeks = calendarMonth(month, []);
  const complete = !!range?.end;
  const span = (trip: OtherTrip) => `${trip.name} (${formatDate(trip.startsOn, lang)} – ${formatDate(trip.endsOn, lang)})`;
  const overlaps = complete ? overlappingTrips({ start: range!.start, end: range!.end! }, otherTrips) : [];
  const monthTrips = otherTrips.filter((trip) => trip.startsOn.slice(0, 7) <= month && month <= trip.endsOn.slice(0, 7));

  const label = later
    ? d.later
    : !range
    ? d.choose
    : range.end
      ? `${formatDate(range.start, lang)} – ${formatDate(range.end, lang)}`
      : `${formatDate(range.start, lang)} – ${d.chooseReturn}`;

  function pick(date: IsoDate) {
    const next = pickRange(range, date);
    setRange(next);
    onPicked?.(next?.end ? { start: next.start, end: next.end } : null);
  }

  return (
    <div className={styles.field}>
      {!inline && <span className={styles.label}>{d.label}</span>}
      {!inline && (
      <button
        type="button"
        className={complete && !later ? styles.trigger : `${styles.trigger} ${styles.empty}`}
        aria-expanded={open}
        disabled={later}
        onClick={() => setOpen(!open)}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
          <rect x="3.5" y="5" width="17" height="15" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <span>{label}</span>
        {complete && !later && <small>{d.nights(nights(range!))}</small>}
      </button>
      )}

      {/* What the form sends; the server checks the dates again. */}
      <input type="hidden" name="startsOn" value={complete && !later ? range!.start : ""} />
      <input type="hidden" name="endsOn" value={complete && !later ? range!.end! : ""} />
      {overlaps.length > 0 && !later && (
        <p className={styles.overlap} role="status">
          {d.overlaps(overlaps.map(span).join(", "))}
        </p>
      )}

      {open && !later && (
        <div className={inline ? `${styles.panel} ${styles.inline}` : styles.panel}>
          <div className={styles.nav}>
            <button
              type="button"
              onClick={() => setMonth(addMonths(month, -1))}
              disabled={month <= min.slice(0, 7)}
              aria-label={t.trips.previousMonth}
            >
              ‹
            </button>
            <b>
              {monthName(month, lang)} {month.slice(0, 4)}
              {t.month.yearSuffix}
            </b>
            <button
              type="button"
              onClick={() => setMonth(addMonths(month, 1))}
              disabled={month >= max.slice(0, 7)}
              aria-label={t.trips.nextMonth}
            >
              ›
            </button>
          </div>
          <div className={styles.grid}>
            {d.weekdays.map((day, i) => (
              <span key={i} className={styles.weekday} aria-hidden>
                {day}
              </span>
            ))}
            {weeks.flatMap((week) =>
              week.days.map((day) => {
                if (!day.inMonth) return <span key={day.date} />;
                const disabled = day.date < min || day.date > max;
                const isStart = range?.start === day.date;
                const isEnd = range?.end === day.date;
                const between = !!range?.end && day.date > range.start && day.date < range.end;
                const taken = tripsOnDay(otherTrips, day.date);
                return (
                  <button
                    key={day.date}
                    type="button"
                    disabled={disabled}
                    aria-pressed={isStart || isEnd}
                    aria-label={
                      taken.length
                        ? d.dayWithTrips(formatDate(day.date, lang), taken.map((trip) => trip.name).join(", "))
                        : formatDate(day.date, lang)
                    }
                    style={taken.length ? ({ "--c": taken[0].colour } as React.CSSProperties) : undefined}
                    className={[
                      styles.day,
                      between ? styles.between : "",
                      isStart ? styles.start : "",
                      isEnd ? styles.end : "",
                      taken.length ? styles.taken : "",
                    ].join(" ")}
                    onClick={() => pick(day.date)}
                  >
                    {day.day}
                  </button>
                );
              }),
            )}
          </div>
          {monthTrips.length > 0 && (
            <div className={styles.legend}>
              <small>{d.otherTrips}</small>
              {monthTrips.map((trip) => (
                <span key={trip.id}>
                  <i style={{ background: trip.colour }} aria-hidden />
                  {span(trip)}
                </span>
              ))}
            </div>
          )}
          <div className={styles.footer}>
            <span>
              {!range ? d.tapStart : complete ? d.nights(nights(range)) + d.again : d.tapEnd}
            </span>
            {!inline && (
              <button type="button" className="btn" disabled={!complete} onClick={() => setOpen(false)}>
                {d.done}
              </button>
            )}
          </div>
        </div>
      )}
      {!inline && (
      <label className={styles.later}>
        <input
          type="checkbox"
          name="datesLater"
          checked={later}
          onChange={(e) => {
            setLater(e.target.checked);
            setOpen(false);
          }}
        />
        <span>
          {d.laterLabel}
          <small>{d.laterHint}</small>
        </span>
      </label>
      )}
      {/* Without dates the plan still has days: as many as asked here. */}
      {!inline && later && (
        <div className={styles.howMany}>
          <span className={styles.howManyQ}>{d.howMany}</span>
          <div className={styles.stepper}>
            <button type="button" aria-label={d.fewerDays} disabled={dayCount <= 1} onClick={() => setDayCount(dayCount - 1)}>
              −
            </button>
            <output aria-live="polite">{d.dayCount(dayCount)}</output>
            <button type="button" aria-label={d.moreDays} disabled={dayCount >= MAX_PLAN_DAYS} onClick={() => setDayCount(dayCount + 1)}>
              +
            </button>
          </div>
          <small>{d.howManyHint}</small>
          <input type="hidden" name="dayCount" value={dayCount} />
        </div>
      )}
    </div>
  );
}
