import Link from "next/link";
import { formatWholeEuros, monthShortName, type Cents, type MonthKey } from "@/plan";
import { Orange } from "./Orange";
import styles from "./Grove.module.css";

type Props = {
  months: { month: MonthKey; total: Cents }[];
  selected?: MonthKey;
};

// The months of the stay as a row of oranges, each sized by its total.
// It is the overview's chart, and every orange opens its Month view.
export function Grove({ months, selected }: Props) {
  const biggest = Math.max(0, ...months.map((m) => m.total));

  return (
    <nav className={styles.grove} aria-label="Mjeseci">
      {months.map(({ month, total }) => {
        const on = month === selected;
        const size = Math.round(30 + 40 * (biggest ? Math.sqrt(total / biggest) : 0));
        return (
          <Link
            key={month}
            href={`/mjesec/${month}`}
            className={on ? `${styles.month} ${styles.on}` : styles.month}
            aria-current={on ? "page" : undefined}
            scroll={false}
          >
            <Orange size={size} leaf={on} dim={!!selected && !on} />
            <b>{monthShortName(month)}</b>
            <small className="num">{formatWholeEuros(total)}</small>
          </Link>
        );
      })}
    </nav>
  );
}
