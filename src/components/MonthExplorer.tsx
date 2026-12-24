"use client";

import Link from "next/link";
import { useState } from "react";
import {
  describeRecurrence,
  formatMoney,
  formatWholeEuros,
  monthName,
  monthShortName,
  monthView,
  type Cents,
  type MonthKey,
  type StayPlan,
} from "@/plan";
import { Orange } from "./Orange";
import styles from "./MonthExplorer.module.css";

type Props = {
  plan: StayPlan;
  viewerId: string;
  months: { month: MonthKey; total: Cents }[];
  categoryNames: Record<string, string>;
  initialMonth: MonthKey;
};

// The months of the stay as a row of oranges (the overview's chart): the
// chosen month is the biggest, the others are sized a little by their total. Tapping one shows that month's Costs by Category right
// below, without leaving the page.
export function MonthExplorer({ plan, viewerId, months, categoryNames, initialMonth }: Props) {
  const [selected, setSelected] = useState(initialMonth);
  const view = monthView(plan, viewerId, selected);
  const biggest = Math.max(0, ...months.map((m) => m.total));

  return (
    <>
      <div className={styles.grove} role="group" aria-label="Mjeseci">
        {months.map(({ month, total }) => {
          const on = month === selected;
          // The chosen month is the big orange; the others stay smaller but
          // still grow a little with their total, so expensive months show.
          const size = on ? 68 : Math.round(30 + 16 * (biggest ? Math.sqrt(total / biggest) : 0));
          return (
            <button
              key={month}
              type="button"
              className={on ? `${styles.month} ${styles.on}` : styles.month}
              aria-pressed={on}
              onClick={() => setSelected(month)}
            >
              <Orange size={size} leaf={on} dim={!on} />
              <b>{monthShortName(month)}</b>
              <small className="num">{formatWholeEuros(total)}</small>
            </button>
          );
        })}
      </div>

      <section aria-live="polite">
        <div className={styles.heading}>
          <h2>
            {monthName(selected)} <small>{selected.slice(0, 4)}.</small>
          </h2>
          <b className="num">{formatMoney(view.total)}</b>
        </div>

        {view.categories.length === 0 && view.trips.length === 0 ? (
          <p className={styles.hint}>Ovaj mjesec još nema troškova.</p>
        ) : (
          view.categories.map((category) => (
            <details key={category.categoryId} className={styles.category}>
              <summary>
                <span className={styles.row}>
                  <span>{categoryNames[category.categoryId] ?? "Ostalo"}</span>
                  <b className="num">{formatMoney(category.total)}</b>
                </span>
                <span className={styles.bar}>
                  <i style={{ width: `${(category.total / view.total) * 100}%` }} />
                </span>
              </summary>
              <ul className={styles.costs}>
                {category.costs.map((line) => (
                  <li key={line.cost.id}>
                    <Link href={`/trosak/${line.cost.id}?od=pregled`}>
                      <span>
                        {line.cost.name}
                        <small>
                          {describeRecurrence(line.cost.recurrence)}
                          {line.cost.sharing === "shared" && " · tvoj udio"}
                        </small>
                      </span>
                      <span className="num">{formatMoney(line.myAmount)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          ))
        )}

        {view.trips.length > 0 && (
          <>
            <h3 className={styles.tripsTitle}>Putovanja</h3>
            {view.trips.map(({ trip, total }) => (
              <Link key={trip.id} href={`/putovanje/${trip.id}`} className="trip-card">
                <span>
                  <b>{trip.name}</b>
                </span>
                <span className="num">{formatMoney(total)}</span>
              </Link>
            ))}
          </>
        )}
      </section>
    </>
  );
}
