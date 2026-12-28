"use client";

import { formatMoney, formatWholeEuros, tripView, type StayPlan } from "@/plan";
import { useI18n } from "@/i18n/I18n";
import { PaidBar, usePaidPlan } from "./Payments";
import styles from "./Payments.module.css";

// Above a Trip's Costs: how much of my part is paid.
export function TripPaid({ plan, viewerId, tripId }: { plan: StayPlan; viewerId: string; tripId: string }) {
  const { lang, t } = useI18n();
  const { myTotal, myPaid } = tripView(usePaidPlan(plan), viewerId, tripId);
  if (!myTotal) return null;
  return (
    <div className={styles.progress}>
      <PaidBar total={myTotal} paid={myPaid} />
      <span>
        {myPaid >= myTotal
          ? `✓ ${t.paid.allDone}`
          : t.paid.paidOf(formatMoney(myPaid, lang).replace(/\s?€$/, ""), formatWholeEuros(myTotal, lang))}
      </span>
    </div>
  );
}
