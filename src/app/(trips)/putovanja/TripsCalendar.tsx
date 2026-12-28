"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  addMonths,
  calendarMonth,
  formatDate,
  formatMoney,
  isDated,
  monthName,
  type IsoDate,
  type MonthKey,
} from "@/plan";
import { useI18n } from "@/i18n/I18n";
import styles from "./calendar.module.css";
import { CurrentLink } from "@/components/CurrentLink";
import { tripColours } from "@/components/tripColor";

export type CalendarTrip = { id: string; name: string; startsOn: IsoDate | null; endsOn: IsoDate | null; myTotal: number };

// The Trips page: the list, a month calendar with every Trip drawn across
// its days, or the map. The list and the map are made on the server and
// passed in.
export function TripsView({
  list,
  map,
  initialView = "list",
  trips,
  firstMonth,
  lastMonth,
  initialMonth,
}: {
  list: ReactNode;
  map: ReactNode;
  initialView?: "list" | "calendar" | "map";
  trips: CalendarTrip[];
  firstMonth: MonthKey;
  lastMonth: MonthKey;
  initialMonth: MonthKey;
}) {
  const { t } = useI18n();
  const [view, setView] = useState(initialView);

  return (
    <>
      <div className={`segmented ${styles.switch}`} role="tablist" aria-label={t.trips.view}>
        {(
          [
            ["list", t.trips.list],
            ["calendar", t.trips.calendar],
            ["map", t.map.tab],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={view === value}
            onClick={() => setView(value)}
          >
            {label}
          </button>
        ))}
      </div>
      {view === "list" ? (
        list
      ) : view === "map" ? (
        map
      ) : (
        <TripsCalendar trips={trips} firstMonth={firstMonth} lastMonth={lastMonth} initialMonth={initialMonth} />
      )}
    </>
  );
}

function TripsCalendar({
  trips,
  firstMonth,
  lastMonth,
  initialMonth,
}: {
  trips: CalendarTrip[];
  firstMonth: MonthKey;
  lastMonth: MonthKey;
  initialMonth: MonthKey;
}) {
  const { lang, t } = useI18n();
  const [month, setMonth] = useState(initialMonth);
  // Trips without dates aren't on the calendar, only listed under it.
  const dated = trips.filter(isDated);
  const undated = trips.filter((trip) => !isDated(trip));
  const weeks = calendarMonth(month, dated);
  const byId = new Map(trips.map((trip) => [trip.id, trip]));
  const colours = tripColours(trips);
  const thisMonth = dated.filter((trip) => trip.startsOn.slice(0, 7) <= month && trip.endsOn.slice(0, 7) >= month);

  return (
    <section className={styles.calendar} aria-label={t.trips.calendarLabel}>
      <div className={styles.nav}>
        <button
          type="button"
          onClick={() => setMonth(addMonths(month, -1))}
          disabled={month <= firstMonth}
          aria-label={t.trips.previousMonth}
        >
          ‹
        </button>
        <h2>
          {monthName(month, lang)} <small>{month.slice(0, 4)}{t.month.yearSuffix}</small>
        </h2>
        <button
          type="button"
          onClick={() => setMonth(addMonths(month, 1))}
          disabled={month >= lastMonth}
          aria-label={t.trips.nextMonth}
        >
          ›
        </button>
      </div>

      <div className={styles.weekdays} aria-hidden>
        {t.trips.weekdays.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>

      {weeks.map((week) => (
        <div key={week.days[0].date} className={styles.week}>
          {week.days.map((day, col) => (
            <span
              key={day.date}
              className={day.inMonth ? styles.day : `${styles.day} ${styles.outside}`}
              style={{ gridColumn: col + 1 }}
            >
              {day.day}
            </span>
          ))}
          {week.bars.map((bar) => {
            const trip = byId.get(bar.tripId)!;
            return (
              <Link
                key={bar.tripId}
                href={`/putovanje/${bar.tripId}`}
                className={[
                  styles.bar,
                  bar.startsHere ? styles.starts : "",
                  bar.endsHere ? styles.ends : "",
                ].join(" ")}
                style={{ ...colours.get(bar.tripId), gridColumn: `${bar.startCol + 1} / ${bar.endCol + 2}`, gridRow: bar.lane + 2 }}
              >
                {trip.name}
              </Link>
            );
          })}
        </div>
      ))}

      {thisMonth.length === 0 && <p className={styles.none}>{t.trips.noneThisMonth}</p>}
      {thisMonth.length + undated.length > 0 && (
        <ul className={styles.list}>
          {thisMonth.map((trip) => (
            <li key={trip.id}>
              <CurrentLink href={`/putovanje/${trip.id}`} style={colours.get(trip.id)}>
                <span>
                  <b>{trip.name}</b>
                  <small>
                    {formatDate(trip.startsOn, lang)} – {formatDate(trip.endsOn, lang)}
                  </small>
                </span>
                <span className="num">{formatMoney(trip.myTotal, lang)}</span>
              </CurrentLink>
            </li>
          ))}
          {undated.map((trip) => (
            <li key={trip.id} className={styles.undated}>
              <CurrentLink href={`/putovanje/${trip.id}`} style={colours.get(trip.id)}>
                <span>
                  <b>{t.trips.undatedTrip(trip.name)}</b>
                  <small>{t.trips.notOnCalendar}</small>
                </span>
                <span className="num">{formatMoney(trip.myTotal, lang)}</span>
              </CurrentLink>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
