"use client";

import { CategoryIcon } from "@/components/CategoryIcon";
import { CostActions } from "@/components/CostSheet";
import { useLeave } from "@/components/NavHistory";
import { useI18n } from "@/i18n/I18n";
import { formatDate, formatMoney, monthShortName, type CostDetails, type MonthKey } from "@/plan";
import styles from "./cost.module.css";

type Student = { id: string; name: string };
type Category = { id: string; name: string; kind: string };

// A Cost's own screen: my part and what it comes to for the stay, the months
// it counts in, the whole Cost and how it is split, and its note.
export function CostScreen({
  details,
  students,
  categories,
  viewerId,
  stayMonths,
  back,
}: {
  details: CostDetails;
  students: Student[];
  categories: Category[];
  viewerId: string;
  stayMonths: MonthKey[];
  back: string;
}) {
  const { lang, t } = useI18n();
  const v = t.costView;
  const leave = useLeave();
  const { cost, trip, myAmount, months, total, whole, shares } = details;
  const money = (amount: number) => formatMoney(amount, lang);
  const nameOf = (id: string) => (id === viewerId ? t.you : (students.find((s) => s.id === id)?.name ?? t.otherStudent));
  const category = categories.find((c) => c.id === cost.categoryId);
  const tag = cost.sharing === "shared" ? v.shared : cost.sharing === "per-person" ? v.perPerson : v.personal;
  const monthly = cost.recurrence.kind === "monthly" && !trip;
  const myShare = whole ? Math.round((myAmount / whole) * 100) : 0;

  return (
    <div className={styles.screen}>
      {category && (
        <span className={styles.category}>
          <span className={styles.icon} aria-hidden>
            <CategoryIcon name={category.name} builtIn={category.kind === "built-in"} />
          </span>
          {category.name} · {tag}
        </span>
      )}

      {/* My part each time, and what it comes to for the whole stay. */}
      <div className={styles.amounts}>
        <div>
          <small>{v.yourPartLabel}</small>
          <b className="num">{money(myAmount)}</b>
          <span>{myAmount ? (monthly ? v.everyMonth : v.once) : v.notYours}</span>
        </div>
        {months.length > 0 && (
          <div className={styles.stay}>
            <small>{v.forStayLabel}</small>
            <b className="num">{money(total)}</b>
          </div>
        )}
      </div>

      {trip ? (
        <p className={styles.card}>
          <small>{v.trip}</small>
          {trip.name} · {formatDate(trip.startsOn, lang)} – {formatDate(trip.endsOn, lang)}
        </p>
      ) : months.length === 0 ? (
        <p className={`${styles.card} ${styles.outside}`}>{v.outside}</p>
      ) : (
        // The months of the stay; those the Cost counts in are orange.
        <div className={styles.card}>
          <div className={styles.months} aria-label={months.map((m) => monthShortName(m, lang)).join(", ")}>
            {stayMonths.map((month) => (
              <span key={month} className={months.includes(month) ? styles.on : undefined}>
                <i aria-hidden />
                {monthShortName(month, lang)}
              </span>
            ))}
          </div>
        </div>
      )}

      {cost.sharing !== "personal" && (
        <div className={styles.card}>
          <p className={styles.whole}>
            {v.wholeCost} <b className="num">{money(whole)}</b>
          </p>
          {cost.sharing === "shared" && (
            <span className={styles.share} aria-hidden>
              <i style={{ width: `${myShare}%` }} />
            </span>
          )}
          <small>
            {cost.sharing === "shared"
              ? v.sharesLine(shares.map((s) => `${nameOf(s.studentId)} ${money(s.amount)}`))
              : `${v.each(money(cost.amount))} · ${shares.map((s) => nameOf(s.studentId)).join(", ")}`}
          </small>
        </div>
      )}

      {cost.note && (
        <p className={styles.note}>
          <small>{v.note}</small>
          {cost.note}
        </p>
      )}

      <CostActions details={details} onBinned={() => leave(back, { previous: true })} />
    </div>
  );
}
