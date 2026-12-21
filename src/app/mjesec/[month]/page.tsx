import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Grove } from "@/components/Grove";
import { Topbar } from "@/components/Topbar";
import { getCurrentStudent } from "@/lib/auth";
import { loadMyPlan } from "@/lib/my-plan";
import { describeRecurrence, formatMoney, monthName, monthView, overview } from "@/plan";
import styles from "./month.module.css";

export const metadata = { title: "Mjesec · Erasmus planer" };

export default function MonthPage({ params }: PageProps<"/mjesec/[month]">) {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">Učitavam mjesec…</p>}>
        <Month params={params} />
      </Suspense>
    </main>
  );
}

async function Month({ params }: Pick<PageProps<"/mjesec/[month]">, "params">) {
  const { month } = await params;
  const student = await getCurrentStudent();
  const mine = await loadMyPlan(student);
  if (!mine) redirect("/");

  const { months } = overview(mine.plan, student.id);
  if (!months.some((m) => m.month === month)) notFound();
  const view = monthView(mine.plan, student.id, month);

  return (
    <>
      <Topbar student={student} back />
      <Grove months={months} selected={month} />

      <div className={styles.heading}>
        <h1>
          {monthName(month)} <small>{month.slice(0, 4)}.</small>
        </h1>
        <b className="num">{formatMoney(view.total)}</b>
      </div>

      {view.categories.length === 0 ? (
        <p className={styles.hint}>
          Ovaj mjesec još nema troškova. <Link href="/trosak/novi">Dodaj trošak</Link>
        </p>
      ) : (
        view.categories.map((category) => (
          <details key={category.categoryId} className={styles.category}>
            <summary>
              <span className={styles.row}>
                <span>{mine.categoryName(category.categoryId)}</span>
                <b className="num">{formatMoney(category.total)}</b>
              </span>
              <span className={styles.bar}>
                <i style={{ width: `${(category.total / view.total) * 100}%` }} />
              </span>
            </summary>
            <ul className={styles.costs}>
              {category.costs.map((line) => (
                <li key={line.cost.id}>
                  <Link href={`/trosak/${line.cost.id}`}>
                    <span>
                      {line.cost.name}
                      <small>{describeRecurrence(line.cost.recurrence)}</small>
                    </span>
                    <span className="num">{formatMoney(line.myAmount)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        ))
      )}

      <Link href="/trosak/novi" className="add-cost" aria-label="Dodaj trošak">
        +
      </Link>
    </>
  );
}
