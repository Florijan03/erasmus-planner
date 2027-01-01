"use client";

import { formatMoney, tripView, type StayPlan } from "@/plan";
import { useI18n } from "@/i18n/I18n";
import { PaidBar, usePaidPlan } from "./Payments";
import styles from "./Payments.module.css";

// Above a Trip's Costs: how much of my part is paid, both to the cent. With
// nothing yet (`empty`), the bar stays, empty, beside "Dodaj trošak putovanja".
export function TripPaid({ plan, viewerId, tripId, empty = false }: { plan: StayPlan; viewerId: string; tripId: string; empty?: boolean }) {
  const { lang, t } = useI18n();
  const { myTotal, myPaid } = tripView(usePaidPlan(plan), viewerId, tripId);
  if (!myTotal && !empty) return null;
  return (
    <div className={styles.progress}>
      <PaidBar total={myTotal} paid={myPaid} />
      <span>
        {myTotal && myPaid >= myTotal
          ? `✓ ${t.paid.allDone}`
          : t.paid.paidOf(formatMoney(myPaid, lang).replace(/\s?€$/, ""), formatMoney(myTotal, lang))}
      </span>
    </div>
  );
}
