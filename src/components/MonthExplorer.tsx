"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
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
  // This month on this device, known only in the browser (no mismatch with the server's render).
  const thisMonth = useSyncExternalStore(
    noChange,
    () => new Intl.DateTimeFormat("en-CA").format(new Date()).slice(0, 7),
    () => null,
  );
  const plan = usePaidPlan(given);
  const [selected, setSelected] = useState<MonthKey | null>(null);
  // More months than fit (a long stay on a phone): the strip opens on this
  // month and fades at the edges it can still scroll to.
  const grove = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });
  useEffect(() => {
    const el = grove.current;
    if (!el) return;
    const measure = () =>
      setEdges({ start: el.scrollLeft > 4, end: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
    const now = el.querySelector<HTMLElement>("[aria-current=date]")?.closest("button");
    if (now && el.scrollWidth > el.clientWidth) el.scrollLeft = now.offsetLeft - (el.clientWidth - now.offsetWidth) / 2;
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      el.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [thisMonth]);
  const stay = overview(plan, viewerId);
  // On a computer a month is always open: the one chosen, or else this one,
  // the first with something still to pay, or the first. On a phone none
  // until one is tapped.
  const wide = useSyncExternalStore(onResize, () => window.matchMedia("(min-width: 1024px)").matches, () => false);
  const fallback =
    stay.months.find((m) => m.month === thisMonth) ?? stay.months.find((m) => m.total > m.paid) ?? stay.months[0];
  const shown = selected ?? (wide ? (fallback?.month ?? null) : null);
  // While a month is open the overview shrinks the stay to one line (phone).
  useEffect(() => {
    const box = grove.current?.closest(".overview");
    if (!box) return;
    if (shown) box.setAttribute("data-month-open", "");
    else box.removeAttribute("data-month-open");
  }, [shown]);
  const view = shown ? monthView(plan, viewerId, shown) : null;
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
      <div
        ref={grove}
        className={styles.grove}
        data-fade-start={edges.start || undefined}
        data-fade-end={edges.end || undefined}
        role="group"
        aria-label={t.month.group}
      >
        {stay.months.map(({ month, total, paid }) => {
          const on = month === shown;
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
                <Orange size={46} leaf={on} dim={!!shown && !on} />
                {/* A ring round the orange, green as far as the month is paid. */}
                <svg className={styles.ring} viewBox="0 0 56 56" width="56" height="56" aria-hidden>
                  <circle cx="28" cy="28" r="26" pathLength="100" />
                  {/* Always there, so a payment grows it rather than drawing it anew. */}
                  <circle cx="28" cy="28" r="26" pathLength="100" strokeDasharray={`${total ? (paid / total) * 100 : 0} 100`} opacity={paid > 0 ? 1 : 0} />
                </svg>
                {done && (
                  <span className={styles.badge}>
                    <Check />
                  </span>
                )}
              </span>
              {/* This month underlined, so the plan has a "now". */}
              <b className={month === thisMonth ? styles.now : undefined} aria-current={month === thisMonth ? "date" : undefined}>
                {monthShortName(month, lang)}
              </b>
              <small className="num">{formatWholeEuros(total, lang)}</small>
              {/* What is still to pay only once some of it is paid; before,
                  it would just repeat the total. */}
              {done ? (
                <small className={`num ${styles.settled}`}>{p.done}</small>
              ) : (
                paid > 0 && <small className={`num ${styles.due}`}>{formatWholeEuros(total - paid, lang)}</small>
              )}
            </button>
          );
        })}
      </div>

      {!view || !shown ? (
        <p className={styles.pick}>{t.month.pick}</p>
      ) : (
        <section aria-live="polite">
          <div className={styles.heading}>
            <h2>
              {monthName(shown, lang)} <small>{shown.slice(0, 4)}{t.month.yearSuffix}</small>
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
                (a, b) => Number(isPaid(plan, a.cost, shown)) - Number(isPaid(plan, b.cost, shown)),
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
                    {/* Each Cost with its paid circle and its Category's icon. */}
                    {lines.map((line) => {
                      const paid = isPaid(plan, line.cost, shown);
                      return (
                        <li key={line.cost.id} className={paid ? `${styles.cost} ${styles.paid}` : styles.cost}>
                          <PaidTick cost={line.cost} month={shown} name={line.cost.name} plan={plan} />
                          <CostButton costId={line.cost.id} month={shown} className={styles.costBody}>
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

const noChange = () => () => {};

function onResize(change: () => void) {
  window.addEventListener("resize", change);
  return () => window.removeEventListener("resize", change);
}
