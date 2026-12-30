"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cloneElement, isValidElement, useEffect, useState, useSyncExternalStore, type ReactElement, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  addMonths,
  calendarMonth,
  tripsForNewCost,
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
// passed in. On a computer, with no Trip open, the calendar or the map fills
// the right side (the Trips stay listed on the left), and the list opens the
// Trip under way, or the next, or the last one, so that side is never empty.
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
  const router = useRouter();
  const pathname = usePathname();
  const wide = useSyncExternalStore(onResize, isWide, () => false);
  const atIndex = pathname === "/putovanja";
  // The right side on a computer, to draw the calendar or the map into.
  const pane = useSyncExternalStore(onResize, () => (wide ? tripsPane() : null), () => null);
  const besideOn = wide && atIndex && view !== "list" && !!pane;

  // The list on a computer opens a Trip rather than leave its side empty.
  useEffect(() => {
    if (!wide || !atIndex || view !== "list") return;
    const today = new Intl.DateTimeFormat("en-CA").format(new Date());
    const dated = tripsForNewCost(trips.filter(isDated), today);
    const next = dated.find((trip) => trip.endsOn! >= today) ?? [...dated].sort((a, b) => (a.endsOn! < b.endsOn! ? 1 : -1))[0] ?? trips[0];
    if (next) router.replace(`/putovanje/${next.id}?tiho`, { scroll: false });
  }, [wide, atIndex, view, trips, router]);

  function choose(next: typeof view) {
    setView(next);
    // A Trip open beside: the calendar or the map takes its place again.
    if (wide && !atIndex && next !== "list") router.push("/putovanja", { scroll: false });
  }

  const asPart = (node: ReactNode, props: Record<string, unknown>) =>
    isValidElement(node) ? cloneElement(node as ReactElement<Record<string, unknown>>, props) : node;
  const calendar = (part: "all" | "grid" | "list") => (
    <TripsCalendar trips={trips} firstMonth={firstMonth} lastMonth={lastMonth} initialMonth={initialMonth} part={part} />
  );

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
            onClick={() => choose(value)}
          >
            {label}
          </button>
        ))}
      </div>
      {view === "list"
        ? list
        : view === "map"
          ? besideOn
            ? asPart(map, { part: "list" })
            : map
          : besideOn
            ? calendar("list")
            : calendar("all")}
      {besideOn &&
        createPortal(
          <div className={styles.beside}>{view === "map" ? asPart(map, { part: "map", fill: true }) : calendar("grid")}</div>,
          pane!,
        )}
    </>
  );
}

function tripsPane() {
  return document.querySelector<HTMLElement>('.panes[data-kind="trips"] > .pane-main');
}

function isWide() {
  return window.matchMedia("(min-width: 1024px)").matches && !!document.querySelector(".deskbar");
}

function onResize(change: () => void) {
  window.addEventListener("resize", change);
  return () => window.removeEventListener("resize", change);
}

// `part`: all of it (a phone), or on a computer the grid beside and the
// month's Trips on the left; both follow the same month.
function TripsCalendar({
  trips,
  firstMonth,
  lastMonth,
  initialMonth,
  part = "all",
}: {
  trips: CalendarTrip[];
  firstMonth: MonthKey;
  lastMonth: MonthKey;
  initialMonth: MonthKey;
  part?: "all" | "grid" | "list";
}) {
  const { lang, t } = useI18n();
  const [month, setMonthHere] = useState(initialMonth);
  // The grid beside and the list on the left show the same month.
  const shared = useSyncExternalStore(onShownMonth, () => shownMonth, () => null);
  const shownHere = part === "all" ? month : (shared ?? month);
  const setMonth = (next: MonthKey) => {
    setMonthHere(next);
    if (part !== "all") setShownMonth(next);
  };
  // Trips without dates aren't on the calendar, only listed under it.
  const dated = trips.filter(isDated);
  const undated = trips.filter((trip) => !isDated(trip));
  const weeks = calendarMonth(shownHere, dated);
  const byId = new Map(trips.map((trip) => [trip.id, trip]));
  const colours = tripColours(trips);
  const thisMonth = dated.filter((trip) => trip.startsOn.slice(0, 7) <= shownHere && trip.endsOn.slice(0, 7) >= shownHere);

  return (
    <section className={styles.calendar} aria-label={t.trips.calendarLabel}>
      {part !== "list" && (
        <>
        <div className={styles.nav}>
          <button
            type="button"
            onClick={() => setMonth(addMonths(shownHere, -1))}
            disabled={shownHere <= firstMonth}
            aria-label={t.trips.previousMonth}
          >
            ‹
          </button>
          <h2>
            {monthName(shownHere, lang)} <small>{shownHere.slice(0, 4)}{t.month.yearSuffix}</small>
          </h2>
          <button
            type="button"
            onClick={() => setMonth(addMonths(shownHere, 1))}
            disabled={shownHere >= lastMonth}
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
        </>
      )}

      {part !== "grid" && (
        <>
          {part === "list" && (
            <h2 className={styles.listMonth}>
              {monthName(shownHere, lang)} <small>{shownHere.slice(0, 4)}{t.month.yearSuffix}</small>
            </h2>
          )}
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
        </>
      )}
    </section>
  );
}

// The month the calendar beside shows, shared with the list on the left.
let shownMonth: MonthKey | null = null;
const shownListeners = new Set<() => void>();
function setShownMonth(month: MonthKey) {
  shownMonth = month;
  for (const listener of shownListeners) listener();
}
function onShownMonth(change: () => void) {
  shownListeners.add(change);
  return () => shownListeners.delete(change);
}
