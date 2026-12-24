import Link from "next/link";
import { Suspense } from "react";
import { Orange } from "@/components/Orange";
import { Topbar } from "@/components/Topbar";
import { MonthExplorer } from "@/components/MonthExplorer";
import { getCurrentStudent, type Student } from "@/lib/auth";
import { loadMyPlan } from "@/lib/my-plan";
import type { ErasmusStay } from "@/lib/stays";
import {
  formatDate,
  formatMoney,
  formatWholeEuros,
  overview,
  tripView,
  type MonthKey,
} from "@/plan";

export default function OverviewPage() {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">Učitavam tvoj plan…</p>}>
        <Overview />
      </Suspense>
    </main>
  );
}

async function Overview() {
  const student = await getCurrentStudent();
  const mine = await loadMyPlan(student);
  if (!mine) return <NoStay student={student} />;

  const { stay, categories } = mine;
  const plan = overview(mine.plan, student.id);
  const costCount = mine.plan.costs.filter((c) => !c.tripId).length;
  const tripCount = mine.plan.trips?.length ?? 0;
  const tripsTotal = (mine.plan.trips ?? []).reduce(
    (sum, trip) => sum + tripView(mine.plan, student.id, trip.id).myTotal,
    0,
  );

  return (
    <>
      <Topbar student={student} label={`Erasmus boravak · ${academicYear(stay)}`} />

      <div className="hero">
        <div className="hero-text">
          <h1 className="title">{stay.city}</h1>
          <p>
            {formatDate(stay.arrivesOn)} – {formatDate(stay.departsOn)}
            <br />
            {plan.months.length} {plural(plan.months.length, "mjesec", "mjeseca", "mjeseci")}
          </p>
        </div>
        <div className="fruit">
          <Orange size={150} leaf />
          <div className="fruit-label">
            <small>trebaš</small>
            <b className="num">{formatWholeEuros(plan.total)}</b>
          </div>
        </div>
      </div>

      <MonthExplorer
        plan={mine.plan}
        viewerId={student.id}
        months={plan.months}
        categoryNames={Object.fromEntries(categories.map((c) => [c.id, c.name]))}
        initialMonth={startingMonth(plan.months.map((m) => m.month))}
      />

      <nav className="overview-links">
        <Link href="/troskovi" className="costs-card">
          <span>
            <b>Moji troškovi</b>
            <small>
              {costCount === 0
                ? "Još nema troškova"
                : `${costCount} ${costsPlural(costCount)} · popis i uređivanje`}
            </small>
          </span>
          <span aria-hidden>→</span>
        </Link>

        <Link href="/putovanja" className="costs-card">
          <span>
            <b>Putovanja</b>
            <small>
              {tripCount === 0
                ? "Još nema putovanja"
                : `${tripCount} ${tripsPlural(tripCount)} · ukupno ${formatMoney(tripsTotal)}`}
            </small>
          </span>
          <span aria-hidden>→</span>
        </Link>
      </nav>

      <Link href="/trosak/novi" className="add-cost" aria-label="Dodaj trošak">
        +
      </Link>
    </>
  );
}

function NoStay({ student }: { student: Student }) {
  return (
    <>
      <Topbar student={student} />
      <div className="hero">
        <div className="hero-text">
          <h1 className="title">Tvoj plan</h1>
        </div>
        <div className="fruit">
          <Orange size={150} leaf />
          <div className="fruit-label">
            <small>trebaš</small>
            <b className="num">{formatWholeEuros(0)}</b>
          </div>
        </div>
      </div>
      <section className="empty">
        <h2>Nema Erasmus boravka</h2>
        <p>
          {student.isAdmin ? (
            <>
              Napravi Erasmus boravak i dodaj studente na <Link href="/admin">admin stranici</Link>.
            </>
          ) : (
            "Administrator te još nije dodao u Erasmus boravak."
          )}
        </p>
      </section>
    </>
  );
}

// The month shown first: the current one during the stay, otherwise the first.
function startingMonth(months: MonthKey[]): MonthKey {
  const now = new Date().toISOString().slice(0, 7);
  return months.includes(now) ? now : months[0];
}

function academicYear(stay: ErasmusStay) {
  const from = stay.arrivesOn.slice(0, 4);
  const to = stay.departsOn.slice(0, 4);
  return from === to ? from : `${from}/${to.slice(2)}`;
}

function tripsPlural(n: number) {
  return plural(n, "putovanje", "putovanja", "putovanja");
}

function costsPlural(n: number) {
  return plural(n, "trošak", "troška", "troškova");
}

function plural(n: number, one: string, few: string, many: string) {
  if (n % 10 === 1 && n % 100 !== 11) return one;
  if (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) return few;
  return many;
}
