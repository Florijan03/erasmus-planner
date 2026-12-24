"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  addMonths,
  calendarMonth,
  formatDate,
  formatMoney,
  monthName,
  type IsoDate,
  type MonthKey,
} from "@/plan";
import styles from "./calendar.module.css";

export type CalendarTrip = { id: string; name: string; startsOn: IsoDate; endsOn: IsoDate; myTotal: number };

const WEEKDAYS = ["Pon", "Uto", "Sri", "Čet", "Pet", "Sub", "Ned"];

// The Trips page: the list, or a month calendar with every Trip drawn across
// its days. The list is rendered on the server and passed in.
export function TripsView({
  list,
  trips,
  firstMonth,
  lastMonth,
  initialMonth,
}: {
  list: ReactNode;
  trips: CalendarTrip[];
  firstMonth: MonthKey;
  lastMonth: MonthKey;
  initialMonth: MonthKey;
}) {
  const [view, setView] = useState<"list" | "calendar">("list");

  return (
    <>
      <div className={styles.switch} role="tablist" aria-label="Prikaz">
        {(
          [
            ["list", "Popis"],
            ["calendar", "Kalendar"],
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
  const [month, setMonth] = useState(initialMonth);
  const weeks = calendarMonth(month, trips);
  const byId = new Map(trips.map((t) => [t.id, t]));
  const thisMonth = trips.filter((t) => t.startsOn.slice(0, 7) <= month && t.endsOn.slice(0, 7) >= month);

  return (
    <section className={styles.calendar} aria-label="Kalendar putovanja">
      <div className={styles.nav}>
        <button
          type="button"
          onClick={() => setMonth(addMonths(month, -1))}
          disabled={month <= firstMonth}
          aria-label="Prethodni mjesec"
        >
          ‹
        </button>
        <h2>
          {monthName(month)} <small>{month.slice(0, 4)}.</small>
        </h2>
        <button
          type="button"
          onClick={() => setMonth(addMonths(month, 1))}
          disabled={month >= lastMonth}
          aria-label="Sljedeći mjesec"
        >
          ›
        </button>
      </div>

      <div className={styles.weekdays} aria-hidden>
        {WEEKDAYS.map((d) => (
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
                  styles[`lane${bar.lane % 3}`],
                ].join(" ")}
                style={{ gridColumn: `${bar.startCol + 1} / ${bar.endCol + 2}`, gridRow: bar.lane + 2 }}
              >
                {trip.name}
              </Link>
            );
          })}
        </div>
      ))}

      {thisMonth.length === 0 ? (
        <p className={styles.none}>U ovom mjesecu nema putovanja.</p>
      ) : (
        <ul className={styles.list}>
          {thisMonth.map((t) => (
            <li key={t.id}>
              <Link href={`/putovanje/${t.id}`}>
                <span>
                  <b>{t.name}</b>
                  <small>
                    {formatDate(t.startsOn)} – {formatDate(t.endsOn)}
                  </small>
                </span>
                <span className="num">{formatMoney(t.myTotal)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
