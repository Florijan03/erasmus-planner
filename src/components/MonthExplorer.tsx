"use client";

import { useState } from "react";
import {
  liveTrips,
  formatMoney,
  formatWholeEuros,
  monthName,
  monthShortName,
  monthView,
  type Cents,
  type MonthKey,
  type StayPlan,
} from "@/plan";
import { useI18n } from "@/i18n/I18n";
import { Orange } from "./Orange";
import styles from "./MonthExplorer.module.css";
import { CategoryIcon } from "./CategoryIcon";
import { CostButton, TripButton } from "./CostSheet";
import { tripColours } from "./tripColor";

type Props = {
  plan: StayPlan;
  viewerId: string;
  months: { month: MonthKey; total: Cents }[];
  categoryNames: Record<string, string>;
};

// The months of the stay as a row of equal oranges, each with its total
// under it. No month is chosen at first; tapping one lifts it, gives it its
// leaf, pales the others and shows its Costs by Category right below;
// tapping it again closes it.
export function MonthExplorer({ plan, viewerId, months, categoryNames }: Props) {
  const { lang, t } = useI18n();
  const [selected, setSelected] = useState<MonthKey | null>(null);
  const view = selected ? monthView(plan, viewerId, selected) : null;
  const colours = tripColours(liveTrips(plan));
  const kindOf = (id: string) => plan.categories?.find((c) => c.id === id)?.kind;
  // Bars are against the month's biggest Category or Trip, so the order reads.
  const biggest = view
    ? Math.max(1, ...view.categories.map((c) => c.total), ...view.trips.map((tr) => tr.total))
    : 1;

  return (
    <>
      <div className={styles.grove} role="group" aria-label={t.month.group}>
        {months.map(({ month, total }) => {
          const on = month === selected;
          return (
            <button
              key={month}
              type="button"
              className={on ? `${styles.month} ${styles.on}` : styles.month}
              aria-pressed={on}
              onClick={() => setSelected(on ? null : month)}
            >
              <Orange size={46} leaf={on} dim={!!selected && !on} />
              <b>{monthShortName(month, lang)}</b>
              <small className="num">{formatWholeEuros(total, lang)}</small>
            </button>
          );
        })}
      </div>

      {!view || !selected ? (
        <p className={styles.pick}>{t.month.pick}</p>
      ) : (
        <section aria-live="polite">
          <div className={styles.heading}>
            <h2>
              {monthName(selected, lang)} <small>{selected.slice(0, 4)}{t.month.yearSuffix}</small>
            </h2>
            <b className="num">{formatMoney(view.total, lang)}</b>
          </div>

          {view.categories.length === 0 && view.trips.length === 0 ? (
            <p className={styles.hint}>{t.month.empty}</p>
          ) : (
            view.categories.map((category) => (
              <details key={category.categoryId} className={styles.category}>
                <summary>
                  <span className={styles.row}>
                    <span>{categoryNames[category.categoryId] ?? t.other}</span>
                    <b className="num">{formatMoney(category.total, lang)}</b>
                    <svg className={styles.chevron} viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m9 6 6 6-6 6" /></svg>
                  </span>
                  <span className={styles.bar}>
                    <i style={{ width: `${(category.total / biggest) * 100}%` }} />
                  </span>
                </summary>
                <ul className={styles.costs}>
                  {/* Each Cost with its Category's icon, and its note if it has one. */}
                  {category.costs.map((line) => (
                    <li key={line.cost.id}>
                      <CostButton costId={line.cost.id} className={styles.cost}>
                        <span className={styles.costIcon} aria-hidden>
                          <CategoryIcon
                            name={categoryNames[category.categoryId] ?? ""}
                            builtIn={kindOf(category.categoryId) === "built-in"}
                          />
                        </span>
                        <span className={styles.costName}>{line.cost.name}</span>
                        <span className="num">{formatMoney(line.myAmount, lang)}</span>
                        {line.cost.note && <small className={styles.costNote}>{line.cost.note}</small>}
                      </CostButton>
                    </li>
                  ))}
                </ul>
              </details>
            ))
          )}

          {/* A Trip is one row among the Categories, in its own colour; it
              opens the Trip in a sheet. */}
          {view.trips.map(({ trip, total }) => (
            <TripButton key={trip.id} tripId={trip.id} className={styles.tripRow} style={colours.get(trip.id)}>
              <span className={styles.row}>
                <span className={styles.tripName}>
                  <i className={styles.tileMark} aria-hidden />
                  {t.month.tripLabel(trip.name)}
                </span>
                <b className="num">{formatMoney(total, lang)}</b>
                <svg className={styles.chevron} viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m9 6 6 6-6 6" /></svg>
              </span>
              <span className={styles.bar}>
                <i style={{ width: `${(total / biggest) * 100}%` }} />
              </span>
            </TripButton>
          ))}
        </section>
      )}
    </>
  );
}
