"use client";

import { CategoryIcon } from "@/components/CategoryIcon";
import { CostActions, CostLink } from "@/components/CostSheet";
import { NoteIcon } from "@/components/Icons";
import { useLeave } from "@/components/NavHistory";
import { useI18n } from "@/i18n/I18n";
import { formatMoney, formatTripDates, monthShortName, type CostDetails, type MonthKey } from "@/plan";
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
      <span className={styles.category}>
        {category && <CategoryIcon name={category.name} builtIn={category.kind === "built-in"} />}
        {[category?.name, tag].filter(Boolean).join(" · ")}
      </span>

      {/* My part each time, and what it comes to for the whole stay. */}
      <div className={styles.two}>
        <div>
          <b className={`num ${styles.mine}`}>{money(myAmount)}</b>
          <span className={styles.meta}>{myAmount ? v.yourPart(monthly ? v.everyMonth : v.once) : v.notYours}</span>
        </div>
        {months.length > 0 && (
          <div className={styles.right}>
            <b className="num">{money(total)}</b>
            <span className={styles.meta}>{v.forStayWord}</span>
          </div>
        )}
      </div>

      {trip ? (
        <p className={styles.line}>
          {v.trip}: <b>{trip.name}</b> · {formatTripDates(trip, lang) ?? t.trip.noDates}
        </p>
      ) : months.length === 0 ? (
        <p className={`${styles.line} ${styles.outside}`}>{v.outside}</p>
      ) : (
        // The months of the stay; those the Cost counts in are orange.
        <section aria-label={months.map((m) => monthShortName(m, lang)).join(", ")}>
          <h2 className={styles.label}>{v.countsIn(months.length, stayMonths.length)}</h2>
          <div className={styles.months}>
            {stayMonths.map((month) => (
              <span key={month} className={months.includes(month) ? styles.on : undefined}>
                <i aria-hidden />
                {monthShortName(month, lang)}
              </span>
            ))}
          </div>
        </section>
      )}

      {cost.sharing !== "personal" && (
        <section>
          <h2 className={styles.label}>
            {v.wholeCost} <b className="num">{money(whole)}</b>
          </h2>
          {cost.sharing === "shared" && (
            <span className={styles.share} aria-hidden>
              <i style={{ width: `${myShare}%` }} />
            </span>
          )}
          <p className={styles.legend}>
            {cost.sharing === "shared"
              ? shares.map((s) => (
                  <span key={s.studentId}>
                    <i className={s.studentId === viewerId ? styles.mineDot : undefined} aria-hidden />
                    {nameOf(s.studentId)} {money(s.amount)}
                  </span>
                ))
              : `${v.each(money(cost.amount))} · ${shares.map((s) => nameOf(s.studentId)).join(", ")}`}
          </p>
        </section>
      )}

      {cost.url && <CostLink url={cost.url} label={v.link} className={styles.link} />}

      {cost.note && (
        <p className={styles.note}>
          <NoteIcon className={styles.noteIcon} label={v.note} />
          <span>{cost.note}</span>
        </p>
      )}

      <CostActions details={details} onBinned={() => leave(back, { previous: true })} />
    </div>
  );
}
