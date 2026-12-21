import Link from "next/link";
import { Suspense } from "react";
import { Orange } from "@/components/Orange";
import { Topbar } from "@/components/Topbar";
import { getCurrentStudent, type Student } from "@/lib/auth";
import { listCosts, listStayCategories } from "@/lib/costs";
import { getMyStay, type ErasmusStay } from "@/lib/stays";
import {
  formatDate,
  formatMoney,
  formatWholeEuros,
  monthName,
  overview,
  type CostLine,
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
  const stay = await getMyStay(student.id);
  if (!stay) return <NoStay student={student} />;

  const [costs, categories] = await Promise.all([listCosts(stay.id), listStayCategories()]);
  const plan = overview({ ...stay, costs }, student.id);
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));
  const categoryOrder = new Map(categories.map((c, i) => [c.id, i]));
  const biggestMonth = Math.max(1, ...plan.months.map((m) => m.total));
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

      <section className={styles.section}>
        <h2>Po mjesecima</h2>
        {plan.months.map((m) => (
          <div key={m.month} className={styles.month}>
            <span className={styles.row}>
              <span>{monthName(m.month)}</span>
              <b className="num">{formatMoney(m.total)}</b>
            </span>
            <span className={styles.bar}>
              <i style={{ width: `${(m.total / biggestMonth) * 100}%` }} />
            </span>
          </div>
        ))}
      </section>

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
                      {categoryName.get(line.cost.categoryId) ?? "Ostalo"} · {when(line)}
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

      <Link href="/trosak/novi" className={styles.add} aria-label="Dodaj trošak">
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

function when({ cost }: CostLine) {
  const r = cost.recurrence;
  if (r.kind === "one-off") return `jednom, ${monthName(r.month)}`;
  if (!r.startMonth && !r.endMonth) return "svaki mjesec";
  const from = r.startMonth ? monthName(r.startMonth) : "početak";
  const to = r.endMonth ? monthName(r.endMonth) : "kraj";
  return `svaki mjesec, ${from} – ${to}`;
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
