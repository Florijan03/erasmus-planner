"use client";

import { formatWholeEuros, overview, type StayPlan } from "@/plan";
import { useI18n } from "@/i18n/I18n";
import { usePaidPlan } from "./Payments";

// The words in the big orange: what the stay comes to, or, once anything is
// ticked as paid, what is still needed out of it.
export function StayNeed({ plan, viewerId }: { plan: StayPlan; viewerId: string }) {
  const { lang, t } = useI18n();
  const { total, paid } = overview(usePaidPlan(plan), viewerId);
  return paid > 0 ? (
    <>
      <small>{t.paid.stillNeed}</small>
      <b className="num">{formatWholeEuros(total - paid, lang)}</b>
      <small>{t.paid.ofTotal(formatWholeEuros(total, lang))}</small>
    </>
  ) : (
    <>
      <small>{t.overview.youNeed}</small>
      <b className="num">{formatWholeEuros(total, lang)}</b>
      <small>{t.overview.forStay}</small>
    </>
  );
}

// Beside the orange: what is paid so far, once anything is.
export function StayPaid({ plan, viewerId }: { plan: StayPlan; viewerId: string }) {
  const { lang, t } = useI18n();
  const { paid } = overview(usePaidPlan(plan), viewerId);
  if (!paid) return null;
  return (
    <p className="stay-paid">
      <i aria-hidden />
      {t.paid.paid(formatWholeEuros(paid, lang))}
    </p>
  );
}
