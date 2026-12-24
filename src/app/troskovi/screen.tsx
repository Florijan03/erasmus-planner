import Link from "next/link";
import { BACK_HOME, Topbar } from "@/components/Topbar";
import type { Student } from "@/lib/auth";
import type { MyPlan } from "@/lib/my-plan";
import { describeRecurrence, formatMoney, overview, type CostLine } from "@/plan";
import styles from "./costs.module.css";

// My Costs of the Erasmus Stay, grouped by Category.
export function CostsScreen({ student, mine }: { student: Student; mine: MyPlan }) {

  // Trip Costs are listed on their Trip, not here.
  const plan = overview({ ...mine.plan, costs: mine.plan.costs.filter((c) => !c.tripId) }, student.id);
  // Grouped by Category, in the Categories' own order. A Cost whose Category
  // I can't see (someone stopped sharing it) is still listed, at the end.
  const known = new Set(mine.categories.map((c) => c.id));
  const groups = [
    ...mine.categories.map((category) => ({
      category: { id: category.id, name: category.name },
      lines: plan.costs.filter((line) => line.cost.categoryId === category.id),
    })),
    {
      category: { id: "unknown", name: "Bez vidljive kategorije" },
      lines: plan.costs.filter((line) => !known.has(line.cost.categoryId)),
    },
  ].filter((group) => group.lines.length > 0);

  return (
    <>
      <Topbar student={student} back={BACK_HOME} />
      <h1 className="title page-title">Moji troškovi</h1>
      <p className={styles.summary}>
        {plan.costs.length} {plural(plan.costs.length)} · za cijeli boravak{" "}
        <b className="num">{formatMoney(plan.total)}</b>
      </p>

      {groups.length === 0 ? (
        <p className={styles.hint}>Još nema troškova. Dodaj prvi zelenim gumbom +.</p>
      ) : (
        groups.map(({ category, lines }) => (
          <section key={category.id} className={styles.section}>
            <h2>
              {category.name}
              <small className="num">{formatMoney(sum(lines))}</small>
            </h2>
            <ul className={styles.costs}>
              {lines.map((line) => (
                <li key={line.cost.id}>
                  <Link href={`/trosak/${line.cost.id}`}>
                    <span className={styles.costName}>
                      {line.cost.name}
                      <small>
                        {describeRecurrence(line.cost.recurrence)}
                        {line.cost.sharing === "shared" &&
                          ` · zajednički, ukupno ${formatMoney(line.cost.amount)}`}
                      </small>
                      {plan.outsideStay.includes(line.cost.id) && (
                        <small className={styles.outside}>izvan boravka, ne ulazi u zbroj</small>
                      )}
                    </span>
                    <b className="num">
                      {formatMoney(line.myAmount)}
                      {line.cost.recurrence.kind === "monthly" && <small>/mj.</small>}
                    </b>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}

      <Link href="/trosak/novi" className="add-cost" aria-label="Dodaj trošak">
        +
      </Link>
    </>
  );
}

function sum(lines: CostLine[]) {
  return lines.reduce((total, line) => total + line.total, 0);
}

function plural(n: number) {
  if (n % 10 === 1 && n % 100 !== 11) return "trošak";
  if (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) return "troška";
  return "troškova";
}
