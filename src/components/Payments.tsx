"use client";

import { createContext, useContext, useMemo, useOptimistic, useTransition } from "react";
import { setPaid } from "@/app/paymentActions";
import { useI18n } from "@/i18n/I18n";
import { isPaid, paymentMonth, type Cost, type MonthKey, type Payment, type StayPlan } from "@/plan";
import styles from "./Payments.module.css";
import { showToast } from "./Toast";

type Paying = { plan: StayPlan; toggle: (cost: Cost, month: MonthKey, name: string) => void };
const Paid = createContext<Paying | null>(null);

const same = (a: Payment, b: Payment) => a.costId === b.costId && a.month === b.month;

// What the Student has paid, ticked at once and saved behind: a tick shows
// straight away and the screens' numbers follow; the saved state replaces it
// when the server answers. When it isn't saved (no internet, a refusal) the
// tick goes back and a note says so, with a way to try again.
export function PaymentsProvider({ plan, children }: { plan: StayPlan; children: React.ReactNode }) {
  const { t } = useI18n();
  const [payments, change] = useOptimistic(plan.payments ?? [], (current, next: { payment: Payment; paid: boolean }) =>
    next.paid ? [...current.filter((p) => !same(p, next.payment)), next.payment] : current.filter((p) => !same(p, next.payment)),
  );
  const [, startTransition] = useTransition();
  const live = useMemo(() => ({ ...plan, payments }), [plan, payments]);
  const save = (payment: Payment, paid: boolean, name: string) =>
    startTransition(async () => {
      change({ payment, paid });
      const saved = await setPaid(payment.costId, payment.month, paid).catch(() => false);
      if (!saved)
        showToast({ text: t.toast.notSaved(name), action: { label: t.failed.retry, run: () => save(payment, paid, name) } });
    });
  const toggle = (cost: Cost, month: MonthKey, name: string) =>
    save({ costId: cost.id, month: paymentMonth(cost, month) }, !isPaid(live, cost, month), name);
  return <Paid.Provider value={{ plan: live, toggle }}>{children}</Paid.Provider>;
}

// Ticking a Cost paid (or back) for a month, from anywhere under the provider.
export function useTick(): ((cost: Cost, month: MonthKey, name: string) => void) | null {
  return useContext(Paid)?.toggle ?? null;
}

// The plan with what is paid as the Student sees it right now.
export function usePaidPlan(plan: StayPlan): StayPlan {
  return useContext(Paid)?.plan ?? plan;
}

// The circle beside a Cost, as on a Trip's plan: tapped, it fills green with
// a tick and the Cost reads as paid; tapped again, it is taken back.
export function PaidTick({ cost, month, name, plan }: { cost: Cost; month: MonthKey; name: string; plan: StayPlan }) {
  const { t } = useI18n();
  const paying = useContext(Paid);
  const paid = isPaid(paying?.plan ?? plan, cost, month);
  return (
    <button
      type="button"
      className={paid ? `${styles.tick} ${styles.on}` : styles.tick}
      aria-pressed={paid}
      aria-label={paid ? t.paid.unmark(name) : t.paid.mark(name)}
      onClick={() => paying?.toggle(cost, month, name)}
    >
      <span aria-hidden>
        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </span>
    </button>
  );
}

// Whether a Cost reads as paid right now, for striking it through.
export function useIsPaid(cost: Cost, month: MonthKey | null, plan: StayPlan): boolean {
  const live = usePaidPlan(plan);
  return month !== null && isPaid(live, cost, month);
}

// A thin bar split into what is paid (green) and what is still to pay.
export function PaidBar({ total, paid, className }: { total: number; paid: number; className?: string }) {
  return (
    <span className={className ? `${styles.ledger} ${className}` : styles.ledger} aria-hidden>
      <i style={{ width: `${total ? (paid / total) * 100 : 0}%` }} />
    </span>
  );
}

// A row of a list with the paid circle in front; struck through once paid.
// Rows that aren't mine keep the circle's room, so the names line up.
export function PaidItem({
  cost,
  month,
  mine,
  plan,
  paidClassName,
  mark,
  children,
}: {
  cost: Cost;
  month: MonthKey | null; // null: it counts in no month yet, so it can't be paid
  mine: boolean;
  plan: StayPlan;
  paidClassName: string;
  mark?: React.ReactNode; // shown in a plain circle where there is nothing to tick
  children: React.ReactNode;
}) {
  const paid = useIsPaid(cost, month, plan);
  return (
    <li className={`${styles.item} ${paid ? paidClassName : ""}`} data-cost={cost.id} data-row>
      {mine && month ? (
        <PaidTick cost={cost} month={month} name={cost.name} plan={plan} />
      ) : (
        <span className={styles.ring} aria-hidden>
          {mark}
        </span>
      )}
      {children}
    </li>
  );
}
