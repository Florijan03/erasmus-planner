import Link from "next/link";
import { BACK_HOME, Topbar } from "@/components/Topbar";
import type { Student } from "@/lib/auth";
import type { MyPlan } from "@/lib/my-plan";
import { formatDate, formatMoney, liveTrips, monthName, stayMonths, tripView } from "@/plan";
import { dictionary } from "@/i18n/dictionary";
import { I18nProvider } from "@/i18n/I18n";
import { TripsView } from "./TripsCalendar";

// Every Trip of the stay with my part of it, as a list or a calendar.
export function TripsScreen({ student, mine }: { student: Student; mine: MyPlan }) {
  const lang = student.language;
  const t = dictionary(lang);
  const trips = liveTrips(mine.plan).map((trip) => tripView(mine.plan, student.id, trip.id));
  const total = trips.reduce((sum, t) => sum + t.myTotal, 0);
  const months = stayMonths(mine.stay.arrivesOn, mine.stay.departsOn);
  // The calendar opens on the next Trip's month, or the stay's first month.
  const today = new Date().toISOString().slice(0, 10);
  const next = trips.find(({ trip }) => trip.endsOn >= today) ?? trips[0];
  const firstMonth = months[0];
  const lastMonth = months[months.length - 1];
  const nextMonth = next?.trip.startsOn.slice(0, 7);
  const initialMonth = nextMonth && nextMonth >= firstMonth && nextMonth <= lastMonth ? nextMonth : firstMonth;

  return (
    <I18nProvider lang={lang}>
      <Topbar student={student} back={BACK_HOME} />
      <h1 className="title page-title">{t.trips.title}</h1>
      <p className="page-summary">
        {t.trips.summary(trips.length)}
        <b className="num">{formatMoney(total, lang)}</b>
      </p>

      <TripsView
        trips={trips.map(({ trip, myTotal }) => ({ ...trip, myTotal }))}
        firstMonth={firstMonth}
        lastMonth={lastMonth}
        initialMonth={initialMonth}
        list={
          <section className="trips">
            {trips.length === 0 && <p className="page-summary">{t.trips.none}</p>}
            {trips.map(({ trip, month, myTotal }) => (
              <Link key={trip.id} href={`/putovanje/${trip.id}`} className="trip-card">
                <span>
                  <b>{trip.name}</b>
                  <small>
                    {formatDate(trip.startsOn, lang)} – {formatDate(trip.endsOn, lang)} ·{" "}
                    {months.includes(month) ? (
                      t.trips.countsIn(monthName(month, lang))
                    ) : (
                      <span className="outside-tag">{t.trips.outside}</span>
                    )}
                  </small>
                </span>
                <span className="num">{formatMoney(myTotal, lang)}</span>
              </Link>
            ))}
          </section>
        }
      />
      <Link href="/putovanje/novo" className="new-trip">
        {t.trips.new}
      </Link>
    </I18nProvider>
  );
}
