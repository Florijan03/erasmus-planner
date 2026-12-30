"use client";

import { CategoryIcon } from "@/components/CategoryIcon";
import Link from "next/link";
import { CostActions, CostLink, PaidRow } from "@/components/CostSheet";
import { usePaidPlan } from "@/components/Payments";
import { NoteIcon } from "@/components/Icons";
import { useLeave } from "@/components/NavHistory";
import { useI18n } from "@/i18n/I18n";
import { formatMoney, formatTripDates, isPaid, monthName, overview, type CostDetails, type MonthKey, type StayPlan } from "@/plan";
import styles from "./cost.module.css";

type Student = { id: string; name: string };
type Category = { id: string; name: string; kind: string };

// A Cost's own screen, the same as its sheet with room to spare: on the left
// my part and what it comes to, whether it is paid, the whole Cost and how
// it is split, its link and note, and what can be done with it; on the right
// (under it on a phone) every month it counts in with what is paid, and its
// Category with what that comes to.
export function CostScreen({
  details,
  students,
  categories,
  viewerId,
  plan: given,
  month,
  back,
}: {
  details: CostDetails;
  students: Student[];
  categories: Category[];
  viewerId: string;
  plan: StayPlan;
  month?: MonthKey; // opened from this month of the overview
  back: string;
}) {
  const plan = usePaidPlan(given);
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
  const today = new Intl.DateTimeFormat("en-CA").format(new Date()).slice(0, 7);
  // The Category, with all of mine in it for the stay.
  const inCategory = overview(plan, viewerId).costs.filter((line) => line.cost.categoryId === cost.categoryId && !line.cost.tripId);
  const categoryTotal = inCategory.reduce((sum, line) => sum + line.total, 0);

  return (
    <div className={styles.screen}>
      <div className={styles.main}>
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
      ) : null}

      <PaidRow details={details} month={month} plan={plan} />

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

      {months.length > 0 && !trip && (
        <aside className={styles.side}>
          <h2>{v.byMonth}</h2>
          <ul className={styles.byMonth}>
            {months.map((m) => {
              const paid = myAmount > 0 && isPaid(plan, cost, m);
              return (
                <li key={m} className={m === (month ?? today) ? styles.current : undefined}>
                  <span>
                    {monthName(m, lang)}
                    {m === today && <small> · {v.thisMonth}</small>}
                  </span>
                  <span className="num">{money(myAmount)}</span>
                  {myAmount > 0 && (
                    <span className={paid ? styles.isPaid : styles.isDue}>{paid ? v.monthPaid : v.monthDue(money(myAmount))}</span>
                  )}
                </li>
              );
            })}
          </ul>
          {category && (
            <Link href={`/troskovi?kategorija=${category.id}`} className={styles.inCategory}>
              <span>{v.inCategory(category.name, inCategory.length)}</span>
              <b className="num">{money(categoryTotal)} ›</b>
            </Link>
          )}
        </aside>
      )}
    </div>
  );
}
