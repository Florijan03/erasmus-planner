"use client";

import { formatWholeEuros, overview, type StayPlan } from "@/plan";
import { useI18n } from "@/i18n/I18n";
import { usePaidPlan } from "./Payments";

// The words in the big orange: what is still needed for the stay, out of
// what it comes to; before anything is paid, only what it comes to.
export function StayNeed({ plan, viewerId }: { plan: StayPlan; viewerId: string }) {
  const { lang, t } = useI18n();
  const { total, paid } = overview(usePaidPlan(plan), viewerId);
  if (!paid)
    return (
      <>
        <small>{t.paid.legendTotal}</small>
        <b className="num">{formatWholeEuros(total, lang)}</b>
      </>
    );
  return (
    <>
      <small>{t.paid.stillNeed}</small>
      <b className="num">{formatWholeEuros(total - paid, lang)}</b>
      <small>{t.paid.ofTotal(formatWholeEuros(total, lang))}</small>
    </>
  );
}

// The months' legend, once something is paid: the grey figure is the month's
// whole, the ring what is paid, the red figure what is still needed. Before,
// each month shows only its whole, which needs no legend.
export function MonthsLegend({ plan, viewerId }: { plan: StayPlan; viewerId: string }) {
  const { t } = useI18n();
  const { paid } = overview(usePaidPlan(plan), viewerId);
  if (!paid) return null;
  return (
    <p className="months-legend">
      <span>
        <i className="legend-total" aria-hidden />
        {t.paid.legendTotal}
      </span>
      <span>
        <i className="legend-paid" aria-hidden />
        {t.paid.legendPaid}
      </span>
      <span>
        <i className="legend-needed" aria-hidden />
        {t.paid.legendNeeded}
      </span>
    </p>
  );
}

// The same in one line, for the stay shrunk while a month is open.
export function StayNeedLine({ plan, viewerId }: { plan: StayPlan; viewerId: string }) {
  const { lang, t } = useI18n();
  const { total, paid } = overview(usePaidPlan(plan), viewerId);
  return paid ? (
    <span>
      {t.paid.stillNeed} <b className="num">{formatWholeEuros(total - paid, lang)}</b> {t.paid.ofTotal(formatWholeEuros(total, lang))}
    </span>
  ) : (
    <span>
      {t.paid.legendTotal} <b className="num">{formatWholeEuros(total, lang)}</b>
    </span>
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
