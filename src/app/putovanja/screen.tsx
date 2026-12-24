import Link from "next/link";
import { BACK_HOME, Topbar } from "@/components/Topbar";
import type { Student } from "@/lib/auth";
import type { MyPlan } from "@/lib/my-plan";
import { formatDate, formatMoney, liveTrips, monthName, stayMonths, tripView } from "@/plan";

// Every Trip of the stay with my part of it.
export function TripsScreen({ student, mine }: { student: Student; mine: MyPlan }) {

  const trips = liveTrips(mine.plan).map((trip) => tripView(mine.plan, student.id, trip.id));
  const total = trips.reduce((sum, t) => sum + t.myTotal, 0);
  const months = stayMonths(mine.stay.arrivesOn, mine.stay.departsOn);

  return (
    <>
      <Topbar student={student} back={BACK_HOME} />
      <h1 className="title page-title">Putovanja</h1>
      <p className="page-summary">
        {trips.length} {tripsPlural(trips.length)} · ukupno <b className="num">{formatMoney(total)}</b>
      </p>

      <section className="trips">
        {trips.length === 0 && <p className="page-summary">Još nema putovanja.</p>}
        {trips.map(({ trip, month, myTotal }) => (
          <Link key={trip.id} href={`/putovanje/${trip.id}`} className="trip-card">
            <span>
              <b>{trip.name}</b>
              <small>
                {formatDate(trip.startsOn)} – {formatDate(trip.endsOn)} ·{" "}
                {months.includes(month) ? (
                  `ulazi u ${monthName(month)}`
                ) : (
                  <span className="outside-tag">izvan boravka, ne ulazi u zbroj</span>
                )}
              </small>
            </span>
            <span className="num">{formatMoney(myTotal)}</span>
          </Link>
        ))}
        <Link href="/putovanje/novo" className="new-trip">
          + Novo putovanje
        </Link>
      </section>
    </>
  );
}

function tripsPlural(n: number) {
  return n % 10 === 1 && n % 100 !== 11 ? "putovanje" : "putovanja";
}
