"use client";

import Link from "next/link";
import { useState } from "react";
import { describeRecurrence, filterCostLines, formatMoney, type CostFilter, type CostLine } from "@/plan";
import { useI18n } from "@/i18n/I18n";
import styles from "./costs.module.css";

type Category = { id: string; name: string };

// My Costs grouped by Category, with a search and filters above them.
export function CostsList({
  lines,
  categories,
  outsideStay,
}: {
  lines: CostLine[];
  categories: Category[];
  outsideStay: string[];
}) {
  const { lang, t } = useI18n();
  const c = t.costs;
  const [filter, setFilter] = useState<CostFilter>({});
  const shown = filterCostLines(lines, filter);
  const filtering = !!(filter.query?.trim() || filter.categoryId || filter.sharing);

  // Grouped by Category, in the Categories' own order. A Cost whose Category
  // I can't see (someone stopped sharing it) is still listed, at the end.
  const known = new Set(categories.map((c) => c.id));
  const groups = [
    ...categories.map((category) => ({
      category,
      lines: shown.filter((line) => line.cost.categoryId === category.id),
    })),
    {
      category: { id: "unknown", name: c.noCategory },
      lines: shown.filter((line) => !known.has(line.cost.categoryId)),
    },
  ].filter((group) => group.lines.length > 0);
  const used = categories.filter((c) => lines.some((l) => l.cost.categoryId === c.id));

  return (
    <>
      {lines.length > 0 && (
        <div className={styles.filters} role="search">
          <input
            type="search"
            value={filter.query ?? ""}
            onChange={(e) => setFilter({ ...filter, query: e.target.value })}
            placeholder={c.search}
            aria-label={c.searchLabel}
          />
          <div className={styles.filterRow}>
            <select
              value={filter.categoryId ?? ""}
              onChange={(e) => setFilter({ ...filter, categoryId: e.target.value || undefined })}
              aria-label={t.costForm.category}
            >
              <option value="">{c.allCategories}</option>
              {used.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <div className={styles.sharing} role="radiogroup" aria-label={t.costForm.whoPays}>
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
                  role="radio"
                  aria-checked={filter.sharing === value}
                  onClick={() => setFilter({ ...filter, sharing: value })}
                >
                  {label}
                </button>
              ))}
            </div>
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
        <p className={styles.hint}>{c.empty}</p>
      ) : groups.length === 0 ? (
        <p className={styles.hint}>{c.noMatch}</p>
      ) : (
        groups.map(({ category, lines: groupLines }) => (
          <section key={category.id} className={styles.section}>
            <h2>
              {category.name}
              <small className="num">{formatMoney(sum(groupLines), lang)}</small>
            </h2>
            <ul className={styles.costs}>
              {groupLines.map((line) => (
                <li key={line.cost.id}>
                  <Link href={`/trosak/${line.cost.id}`}>
                    <span className={styles.costName}>
                      {line.cost.name}
                      <small>
                        {describeRecurrence(line.cost.recurrence, lang)}
                        {line.cost.sharing === "shared" && c.sharedTotal(formatMoney(line.cost.amount, lang))}
                      </small>
                      {outsideStay.includes(line.cost.id) && (
                        <small className={styles.outside}>{c.outside}</small>
                      )}
                    </span>
                    <b className="num">
                      {formatMoney(line.myAmount, lang)}
                      {line.cost.recurrence.kind === "monthly" && <small>{c.perMonth}</small>}
                    </b>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </>
  );
}

function sum(lines: CostLine[]) {
  return lines.reduce((total, line) => total + line.total, 0);
}
