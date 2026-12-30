import { BACK_HOME, Topbar } from "@/components/Topbar";
import { dictionary } from "@/i18n/dictionary";
import { I18nProvider } from "@/i18n/I18n";
import type { Student } from "@/lib/auth";
import type { MyPlan } from "@/lib/my-plan";
import {
  formatDate,
  formatMoney,
  formatTripDates,
  freeWeekends,
  isDated,
  liveTrips,
  monthName,
  stayMonths,
  tripNights,
  tripView,
  type Place,
  type PlanItem,
  type TripView,
} from "@/plan";
import { AddSheet } from "@/components/AddSheet";
import { tripColours } from "@/components/tripColor";
import { CostSheetProvider } from "@/components/CostSheet";
import { CurrentLink } from "@/components/CurrentLink";
import { TripsView } from "./TripsCalendar";
import { TripsMap } from "./TripsMap";
import styles from "./timeline.module.css";

// Every Trip of the stay with my part of it: a timeline from arrival to
// departure, with the free weekends between Trips, or a calendar.
export function TripsScreen({
  student,
  mine,
  home,
  initialView,
  planItems = [],
}: {
  student: Student;
  mine: MyPlan;
  home: Place | null;
  planItems?: PlanItem[]; // the plans' items with a place, for the map
  initialView?: "list" | "calendar" | "map";
}) {
  const lang = student.language;
  const t = dictionary(lang);
  const { stay } = mine;
  const trips = liveTrips(mine.plan).map((trip) => tripView(mine.plan, student.id, trip.id));
  const total = trips.reduce((sum, v) => sum + v.myTotal, 0);
  const months = stayMonths(stay.arrivesOn, stay.departsOn);
  const firstMonth = months[0];
  const lastMonth = months[months.length - 1];
  // The calendar opens on the next Trip's month, or the stay's first month.
  // Today in Central European time (the server runs on UTC, an hour or two behind).
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());
  const dated = trips.filter(({ trip }) => isDated(trip));
  const next = dated.find(({ trip }) => trip.endsOn! >= today) ?? dated[0];
  const nextMonth = next?.trip.startsOn!.slice(0, 7);
  const initialMonth = nextMonth && nextMonth >= firstMonth && nextMonth <= lastMonth ? nextMonth : firstMonth;

  const who = (v: TripView) => {
    const others = v.trip.participantIds
      .filter((id) => id !== student.id)
      .map((id) => stay.students.find((s) => s.id === id)?.name ?? t.otherStudent);
    return others.length ? t.trips.withPeople(others.join(", ")) : t.trips.onlyYou;
  };
  const stop = (v: TripView) => (
    <CurrentLink key={v.trip.id} href={`/putovanje/${v.trip.id}`} className={styles.stop} style={colours.get(v.trip.id)}>
      <span className={styles.stopHead}>
        <b>{v.trip.name}</b>
        <span className="num">{formatMoney(v.myTotal, lang)}</span>
      </span>
      <small>
        {isDated(v.trip)
          ? `${formatTripDates(v.trip, lang)} · ${t.dates.nights(tripNights(v.trip)!)}`
          : t.trip.noDates}
      </small>
      <small>{who(v)}</small>
    </CurrentLink>
  );
  const colours = tripColours(trips.map((v) => v.trip));
  const outside = trips.filter((v) => v.month && !months.includes(v.month));
  const undated = trips.filter((v) => !v.month);

  const timeline = (
    <ol className={styles.timeline}>
      {months.map((month, i) => {
        const inMonth = trips.filter((v) => v.month === month);
        const free = freeWeekends(month, stay, trips.map((v) => v.trip).filter(isDated));
        const edge =
          i === 0
            ? t.trips.arrival(formatDate(stay.arrivesOn, lang))
            : i === months.length - 1
              ? t.trips.departure(formatDate(stay.departsOn, lang))
              : null;
        return (
          <li key={month} className={styles.month}>
            <h2>{monthName(month, lang)}</h2>
            <p className={styles.free}>
              {[edge, inMonth.length === 0 ? t.trips.noTrips : null, t.trips.freeWeekends(free)]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {inMonth.map(stop)}
          </li>
        );
      })}
      {outside.length > 0 && (
        <li className={styles.month}>
          <h2 className="outside-tag">{t.trips.outsideTitle}</h2>
          {outside.map(stop)}
        </li>
      )}
      {undated.length > 0 && (
        <li className={`${styles.month} ${styles.undated}`}>
          <h2>{t.trips.undatedTitle}</h2>
          <p className={styles.free}>{t.trips.undatedHint}</p>
          {undated.map(stop)}
        </li>
      )}
    </ol>
  );

  return (
    <I18nProvider lang={lang}>
      <CostSheetProvider plan={mine.plan} viewerId={student.id} students={mine.stay.students} openBeside>
      <Topbar student={student} back={BACK_HOME} />
      <h1 className="title page-title">{t.trips.title}</h1>
      <p className="page-summary">
        {t.trips.summary(trips.length)}
        <b className="num">{formatMoney(total, lang)}</b>
      </p>

      <TripsView
        initialView={initialView}
        map={
          <TripsMap
            trips={trips
              .filter(({ trip }) => trip.place)
              .map(({ trip }) => ({
                id: trip.id,
                name: trip.name,
                lat: trip.place!.lat,
                lng: trip.place!.lng,
                colour: String((colours.get(trip.id) as Record<string, string>)["--trip"]),
              }))}
            list={trips.map(({ trip, myTotal }) => ({
              id: trip.id,
              name: trip.name,
              colour: String((colours.get(trip.id) as Record<string, string>)["--trip"]),
              dates: formatTripDates(trip, lang) ?? t.trip.noDates,
              total: formatMoney(myTotal, lang),
              placed: !!trip.place,
            }))}
            home={home}
            items={planItems
              .filter((item) => item.place && colours.has(item.tripId))
              .map((item) => ({
                id: item.id,
                tripId: item.tripId,
                name: item.name,
                kind: item.kind,
                status: item.status,
                colour: String((colours.get(item.tripId) as Record<string, string>)["--trip"]),
                lat: item.place!.lat,
                lng: item.place!.lng,
              }))}
          />
        }
        trips={trips.map(({ trip, myTotal }) => ({ ...trip, myTotal }))}
        firstMonth={firstMonth}
        lastMonth={lastMonth}
        initialMonth={initialMonth}
        list={timeline}
      />

      <AddSheet />
      </CostSheetProvider>
    </I18nProvider>
  );
}
