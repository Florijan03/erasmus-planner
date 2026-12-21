import Link from "next/link";
import { Suspense } from "react";
import { Orange } from "@/components/Orange";
import { Topbar } from "@/components/Topbar";
import { MonthExplorer } from "@/components/MonthExplorer";
import { getCurrentStudent, type Student } from "@/lib/auth";
import { loadMyPlan } from "@/lib/my-plan";
import type { ErasmusStay } from "@/lib/stays";
import {
  describeRecurrence,
  formatDate,
  formatMoney,
  formatWholeEuros,
  overview,
  type MonthKey,
} from "@/plan";
import styles from "./overview.module.css";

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

  const { stay, categories, categoryName } = mine;
  const plan = overview(mine.plan, student.id);
  const categoryOrder = new Map(categories.map((c, i) => [c.id, i]));
  const lines = [...plan.costs].sort(
    (a, b) =>
      (categoryOrder.get(a.cost.categoryId) ?? 99) - (categoryOrder.get(b.cost.categoryId) ?? 99),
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

      <section className={styles.section}>
        <h2>Moji troškovi</h2>
        {lines.length === 0 ? (
          <p className={styles.hint}>Još nema troškova. Dodaj prvi zelenim gumbom +.</p>
        ) : (
          <ul className={styles.costs}>
            {lines.map((line) => (
              <li key={line.cost.id}>
                <Link href={`/trosak/${line.cost.id}`}>
                  <span className={styles.costName}>
                    {line.cost.name}
                    <small>
                      {categoryName(line.cost.categoryId)} · {describeRecurrence(line.cost.recurrence)}
                    </small>
                    {plan.outsideStay.includes(line.cost.id) && (
                      <small className={styles.outside}>izvan boravka, ne ulazi u zbroj</small>
                    )}
                  </span>
                  <b className="num">
                    {formatMoney(line.cost.amount)}
                    {line.cost.recurrence.kind === "monthly" && <small>/mj.</small>}
                  </b>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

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

function plural(n: number, one: string, few: string, many: string) {
  if (n % 10 === 1 && n % 100 !== 11) return one;
  if (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) return few;
  return many;
}
