"use client";

import { useState } from "react";
import {
  isPaid,
  liveTrips,
  formatMoney,
  formatWholeEuros,
  monthName,
  monthShortName,
  monthView,
  overview,
  type MonthKey,
  type StayPlan,
} from "@/plan";
import { useI18n } from "@/i18n/I18n";
import { Orange } from "./Orange";
import styles from "./MonthExplorer.module.css";
import { CategoryIcon } from "./CategoryIcon";
import { CostButton, TripButton } from "./CostSheet";
import { PaidBar, PaidTick, usePaidPlan } from "./Payments";
import { tripColours } from "./tripColor";

type Props = {
  plan: StayPlan;
  viewerId: string;
  categoryNames: Record<string, string>;
};

const Check = () => (
  <svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

// The months of the stay as a row of equal oranges, each with its total
// under it. No month is chosen at first; tapping one lifts it, gives it its
// leaf, pales the others and shows its Costs by Category right below;
// tapping it again closes it. Each month reads like a small bill: what it
// costs, what is paid and what is still to pay.
export function MonthExplorer({ plan: given, viewerId, categoryNames }: Props) {
  const { lang, t } = useI18n();
  const p = t.paid;
  const plan = usePaidPlan(given);
  const [selected, setSelected] = useState<MonthKey | null>(null);
  const stay = overview(plan, viewerId);
  const view = selected ? monthView(plan, viewerId, selected) : null;
  const colours = tripColours(liveTrips(plan));
  const kindOf = (id: string) => plan.categories?.find((c) => c.id === id)?.kind;
  // Bars are against the month's biggest Category or Trip, so the order reads.
  const biggest = view
    ? Math.max(1, ...view.categories.map((c) => c.total), ...view.trips.map((tr) => tr.total))
    : 1;
  const money = (cents: number) => formatMoney(cents, lang);

  // A bar against the biggest, its paid part green.
  const bar = (total: number, paid: number) => (
    <span className={styles.bar}>
      <i style={{ width: `${(total / biggest) * 100}%` }}>
        <b style={{ width: `${total ? (paid / total) * 100 : 0}%` }} />
      </i>
    </span>
  );

  return (
    <>
      <div className={styles.grove} role="group" aria-label={t.month.group}>
        {stay.months.map(({ month, total, paid }) => {
          const on = month === selected;
          const done = total > 0 && paid >= total;
          return (
            <button
              key={month}
              type="button"
              className={on ? `${styles.month} ${styles.on}` : styles.month}
              aria-pressed={on}
              onClick={() => setSelected(on ? null : month)}
            >
              <span className={styles.fruit}>
                <Orange size={46} leaf={on} dim={!!selected && !on} />
                {/* A ring round the orange, green as far as the month is paid. */}
                <svg className={styles.ring} viewBox="0 0 56 56" width="56" height="56" aria-hidden>
                  <circle cx="28" cy="28" r="26" pathLength="100" />
                  {paid > 0 && <circle cx="28" cy="28" r="26" pathLength="100" strokeDasharray={`${total ? (paid / total) * 100 : 0} 100`} />}
                </svg>
                {done && (
                  <span className={styles.badge}>
                    <Check />
                  </span>
                )}
              </span>
              <b>{monthShortName(month, lang)}</b>
              <small className="num">{formatWholeEuros(total, lang)}</small>
              {total > 0 && (
                <small className={done ? `num ${styles.settled}` : `num ${styles.due}`}>
                  {done ? p.done : formatWholeEuros(total - paid, lang)}
                </small>
              )}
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
            <b className="num">{money(view.total)}</b>
          </div>
          {view.total > 0 && (
            <div className={styles.bill}>
              <PaidBar total={view.total} paid={view.paid} />
              <p>
                {view.paid ? <span className={styles.settled}>{p.paid(money(view.paid))}</span> : <span>{p.nothingYet}</span>}
                {view.paid < view.total ? (
                  <b className={styles.due}>{p.still(money(view.total - view.paid))}</b>
                ) : (
                  <b className={styles.settled}>✓ {p.allDone}</b>
                )}
              </p>
            </div>
          )}

          {view.categories.length === 0 && view.trips.length === 0 ? (
            <p className={styles.hint}>{t.month.empty}</p>
          ) : (
            view.categories.map((category) => {
              // Paid Costs go to the bottom of their Category, as on a Trip's plan.
              const lines = [...category.costs].sort(
                (a, b) => Number(isPaid(plan, a.cost, selected)) - Number(isPaid(plan, b.cost, selected)),
              );
              const left = category.total - category.paid;
              return (
                <details key={category.categoryId} className={styles.category}>
                  <summary>
                    <span className={styles.row}>
                      <span>{categoryNames[category.categoryId] ?? t.other}</span>
                      <b className="num">{money(category.total)}</b>
                      <svg className={styles.chevron} viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m9 6 6 6-6 6" /></svg>
                    </span>
                    {bar(category.total, category.paid)}
                    {category.paid > 0 && (
                      <small className={styles.sub}>
                        {left === 0 ? (
                          <span className={styles.settled}>✓ {p.done}</span>
                        ) : (
                          <>
                            {p.paid(money(category.paid))} · <span className={styles.due}>{p.still(money(left))}</span>
                          </>
                        )}
                      </small>
                    )}
                  </summary>
                  <ul className={styles.costs}>
                    {/* Each Cost with its paid circle, its Category's icon, and its note if it has one. */}
                    {lines.map((line) => {
                      const paid = isPaid(plan, line.cost, selected);
                      return (
                        <li key={line.cost.id} className={paid ? `${styles.cost} ${styles.paid}` : styles.cost}>
                          <PaidTick cost={line.cost} month={selected} name={line.cost.name} plan={plan} />
                          <CostButton costId={line.cost.id} month={selected} className={styles.costBody}>
                            <span className={styles.costIcon} aria-hidden>
                              <CategoryIcon
                                name={categoryNames[category.categoryId] ?? ""}
                                builtIn={kindOf(category.categoryId) === "built-in"}
                              />
                            </span>
                            <span className={styles.costName}>{line.cost.name}</span>
                            <span className={styles.costAmount}>
                              <span className="num">{money(line.myAmount)}</span>
                              {paid && <small>{p.done}</small>}
                            </span>
                            {line.cost.note && <small className={styles.costNote}>{line.cost.note}</small>}
                          </CostButton>
                        </li>
                      );
                    })}
                  </ul>
                </details>
              );
            })
          )}

          {/* A Trip is one row among the Categories, in its own colour; it
              opens the Trip in a sheet. Its Costs are ticked on the Trip. */}
          {view.trips.map(({ trip, total, paid }) => (
            <TripButton key={trip.id} tripId={trip.id} className={styles.tripRow} style={colours.get(trip.id)}>
              <span className={styles.row}>
                <span className={styles.tripName}>
                  <i className={styles.tileMark} aria-hidden />
                  {t.month.tripLabel(trip.name)}
                </span>
                <b className="num">{money(total)}</b>
                <svg className={styles.chevron} viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m9 6 6 6-6 6" /></svg>
              </span>
              {bar(total, paid)}
              {total > 0 && (
                <small className={styles.sub}>
                  {paid >= total ? (
                    <span className={styles.settled}>✓ {p.allDone}</span>
                  ) : paid ? (
                    <>
                      {p.paidOf(formatMoney(paid, lang), formatWholeEuros(total, lang))} ·{" "}
                      <span className={styles.due}>{p.still(money(total - paid))}</span>
                    </>
                  ) : (
                    p.tripNothingYet
                  )}
                  {" · "}
                  {p.ticksOnTrip}
                </small>
              )}
            </TripButton>
          ))}
        </section>
      )}
    </>
  );
}
