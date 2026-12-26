"use client";

import { CostActions, CostFacts } from "@/components/CostSheet";
import { useLeave } from "@/components/NavHistory";
import { useI18n } from "@/i18n/I18n";
import { formatMoney, monthShortName, type CostDetails, type MonthKey } from "@/plan";
import styles from "./cost.module.css";

type Student = { id: string; name: string };
type Category = { id: string; name: string; kind: string };

// Everything on the Cost's sheet, plus the months of the stay it counts in.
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
  const leave = useLeave();
  const { myAmount, months, total } = details;

  return (
    <div className={styles.screen}>
      <CostFacts details={details} students={students} categories={categories} viewerId={viewerId} withTitle={false} />

      {months.length > 0 && (
        <section className={styles.months}>
          <h2>{t.costView.monthsTitle}</h2>
          <div className={styles.bars}>
            {stayMonths.map((month) => (
              <span key={month} className={months.includes(month) ? styles.on : undefined}>
                <i aria-hidden />
                {monthShortName(month, lang)}
              </span>
            ))}
          </div>
          <p>{t.costView.monthsSum(months.length, formatMoney(myAmount, lang), formatMoney(total, lang))}</p>
        </section>
      )}

      <CostActions details={details} onBinned={() => leave(back, { previous: true })} />
    </div>
  );
}
