import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Topbar } from "@/components/Topbar";
import { getCurrentStudent } from "@/lib/auth";
import { loadMyPlan } from "@/lib/my-plan";
import { describeRecurrence, formatMoney, overview, type CostLine } from "@/plan";
import styles from "./costs.module.css";

export const metadata = { title: "Moji troškovi · Erasmus planer" };

export default function CostsPage() {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">Učitavam troškove…</p>}>
        <Costs />
      </Suspense>
    </main>
  );
}

async function Costs() {
  const student = await getCurrentStudent();
  const mine = await loadMyPlan(student);
  if (!mine) redirect("/");

  const plan = overview(mine.plan, student.id);
  // Grouped by Category, in the Categories' own order.
  const groups = mine.categories
    .map((category) => ({
      category,
      lines: plan.costs.filter((line) => line.cost.categoryId === category.id),
    }))
    .filter((group) => group.lines.length > 0);

  return (
    <>
      <Topbar student={student} back />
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
                      <small>{describeRecurrence(line.cost.recurrence)}</small>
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
