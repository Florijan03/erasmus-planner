"use client";

import { SearchField } from "@/components/SearchField";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { CostButton } from "@/components/CostSheet";
import { describeRecurrence, filterCostLines, formatMoney, formatTripDates, type CostFilter, type CostLine } from "@/plan";
import { useI18n } from "@/i18n/I18n";
import styles from "./costs.module.css";

type Category = { id: string; name: string };
type TripInfo = { id: string; name: string; startsOn: string | null; endsOn: string | null };

// My Costs grouped by Category, then each Trip's Costs under its name, with
// a search and filters above them.
export function CostsList({
  lines,
  categories,
  trips,
  outsideStay,
}: {
  lines: CostLine[];
  categories: Category[];
  trips: TripInfo[];
  outsideStay: string[];
}) {
  const { lang, t } = useI18n();
  const c = t.costs;
  // ?kategorija=<id>: opened from a Cost's "U kategoriji …", that Category only.
  const asked = useSearchParams().get("kategorija") ?? undefined;
  const [filter, setFilter] = useState<CostFilter>({ categoryId: asked });
  const [askedFor, setAskedFor] = useState(asked);
  if (asked !== askedFor) {
    setAskedFor(asked);
    setFilter({ ...filter, categoryId: asked });
  }
  const shown = filterCostLines(lines, filter);
  const filtering = !!(filter.query?.trim() || filter.categoryId || filter.sharing);

  // Grouped by Category, in the Categories' own order. A Cost whose Category
  // I can't see (someone stopped sharing it) is still listed, at the end.
  const known = new Set(categories.map((c) => c.id));
  const stayLines = shown.filter((line) => !line.cost.tripId);
  const groups = [
    ...categories.map((category) => ({
      category,
      lines: stayLines.filter((line) => line.cost.categoryId === category.id),
    })),
    {
      category: { id: "unknown", name: c.noCategory },
      lines: stayLines.filter((line) => !known.has(line.cost.categoryId)),
    },
  ].filter((group) => group.lines.length > 0);
  // Each Trip in the order they leave (those without dates last), with its Costs.
  const tripGroups = trips
    .map((trip) => ({ trip, lines: shown.filter((line) => line.cost.tripId === trip.id) }))
    .filter((group) => group.lines.length > 0);
  const used = categories.filter((c) => lines.some((l) => l.cost.categoryId === c.id));

  return (
    <>
      {lines.length > 0 && (
        <div className={styles.filters} role="search">
          {/* The search, and the Categories in use as a quiet select beside it. */}
          <div className={styles.searchRow}>
            <SearchField
              type="search"
              value={filter.query ?? ""}
              onValue={(query) => setFilter({ ...filter, query })}
              placeholder={c.search}
              aria-label={c.searchLabel}
            />
            <label className={styles.categorySelect}>
              <span>{used.find((cat) => cat.id === filter.categoryId)?.name ?? t.costForm.category}</span>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="m6 9 6 6 6-6" />
              </svg>
              <select
                value={filter.categoryId ?? ""}
                onChange={(e) => setFilter({ ...filter, categoryId: e.target.value || undefined })}
                aria-label={t.costForm.category}
              >
                <option value="">{c.allCategories}</option>
                {used.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {/* Who pays, as one switch. */}
          <div className="segmented" role="group" aria-label={c.whoPays}>
            {(
              [
                [undefined, c.all],
                ["shared", c.shared],
                ["mine", c.mine],
              ] as const
            ).map(([value, label]) => (
              <button
                key={label}
                type="button"
                aria-pressed={value === undefined ? !filter.sharing : filter.sharing === value}
                onClick={() => setFilter({ ...filter, sharing: value })}
              >
                {label}
              </button>
            ))}
          </div>
          {filtering && (
            <p className={styles.found} role="status">
              {c.shown(shown.length, lines.length)}
              <b className="num">{formatMoney(sum(shown), lang)}</b>{" "}
              <button type="button" onClick={() => setFilter({})}>
                {c.reset}
              </button>
            </p>
          )}
        </div>
      )}

      {lines.length === 0 ? (
        <p className={styles.hint}>
          <span className="phone-only">{c.empty}</span>
          <span className="desk-only">{c.emptyDesk}</span>
        </p>
      ) : groups.length === 0 && tripGroups.length === 0 ? (
        <p className={styles.hint}>{c.noMatch}</p>
      ) : (
        <>
          {groups.map(({ category, lines: groupLines }) => (
            <section key={category.id} className={styles.section}>
              <h2>
                {category.name}
                <small className="num">{formatMoney(sum(groupLines), lang)}</small>
              </h2>
              {costList(groupLines)}
            </section>
          ))}
          {tripGroups.map(({ trip, lines: groupLines }) => {
            const dates = formatTripDates(trip, lang);
            return (
              <section key={trip.id} className={styles.section}>
                <h2 className={styles.tripHead}>
                  <Link href={`/putovanje/${trip.id}`}>{c.tripTitle} · {trip.name}</Link>
                  {/* Without dates its Costs count nowhere yet: what they come to, apart. */}
                  <small className="num">
                    {formatMoney(dates ? sum(groupLines) : groupLines.reduce((s, l) => s + l.myAmount, 0), lang)}
                  </small>
                </h2>
                <p className={styles.tripDates}>{dates ?? c.tripUndated}</p>
                {costList(groupLines)}
              </section>
            );
          })}
        </>
      )}
    </>
  );

  function costList(groupLines: CostLine[]) {
    return (
      <ul className={styles.costs}>
        {groupLines.map((line) => (
          <li key={line.cost.id} data-row>
            <CostButton costId={line.cost.id}>
              <span className={styles.costName}>
                <span className={styles.nameLine}>
                  {line.cost.name}
                  {line.cost.note && <svg className={styles.noteIcon} viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label={t.costView.hasNote}><path d="M6 3.5h9l3.5 3.5v13.5H6z" /><path d="M9 11h6M9 14.5h6M9 18h3.5" /></svg>}
                  {line.cost.url && <svg className={styles.noteIcon} viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label={t.costView.hasLink}><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></svg>}
                </span>
                <small>
                  {/* On a Trip, who carries it (every Trip Cost is paid once). */}
                  {line.cost.tripId
                    ? line.cost.sharing === "per-person"
                      ? t.costView.perPerson
                      : line.cost.sharing === "shared"
                        ? c.sharedTotal(formatMoney(line.cost.amount, lang)).replace(/^ · /, "")
                        : t.costView.personal
                    : describeRecurrence(line.cost.recurrence, lang)}
                  {!line.cost.tripId && line.cost.sharing === "shared" && c.sharedTotal(formatMoney(line.cost.amount, lang))}
                </small>
                {outsideStay.includes(line.cost.id) && (
                  <small className={styles.outside}>{c.outside}</small>
                )}
              </span>
              <b className="num">
                {formatMoney(line.myAmount, lang)}
                {line.cost.recurrence.kind === "monthly" && <span className={styles.perMonth}>{c.perMonth}</span>}
              </b>
            </CostButton>
          </li>
        ))}
      </ul>
    );
  }
}

function sum(lines: CostLine[]) {
  return lines.reduce((total, line) => total + line.total, 0);
}
