"use client";

import Link from "next/link";
import { useLayoutEffect, useState } from "react";
import { useI18n } from "@/i18n/I18n";
import type { PlanDay, PlanItem, PlanPlace } from "@/plan";
import { TripPlan } from "./TripPlan";
import styles from "./plan.module.css";

type Tab = "costs" | "plan";

// Troškovi · Plan on a Trip. The choice is kept in the address (?prikaz=plan)
// without loading the screen again, and the blue + adds to the open tab (on
// a computer, a button under the tabs).
export function TripTabs({
  initial,
  costs,
  items,
  costIds,
  tripId,
  students,
  where,
  initialOpen,
  leftOut,
  days,
}: {
  initial: Tab;
  costs: React.ReactNode;
  items: PlanItem[];
  costIds: string[]; // the Trip's Costs (not in the Bin), for items turned into one
  tripId: string;
  students: { id: string; name: string }[];
  where: { near: PlanPlace | null; home: PlanPlace | null; colour: string }; // for the plan's places
  initialOpen?: string; // a plan item to open, e.g. from the map of every Trip
  leftOut?: string; // plan items new dates left without a day ("id:day,…")
  days: PlanDay[];
}) {
  const { t } = useI18n();
  const [tab, setTab] = useState<Tab>(initial);
  // An item asked for from a map shows on the plan, also on a Trip already open.
  const [asked, setAsked] = useState(initialOpen);
  if (initialOpen !== asked) {
    setAsked(initialOpen);
    if (initialOpen) setTab("plan");
  }
  const [adding, setAdding] = useState(false);
  useLayoutEffect(() => () => setAdding(false), []);

  function choose(next: Tab) {
    setTab(next);
    const url = new URL(window.location.href);
    if (next === "plan") url.searchParams.set("prikaz", "plan");
    else url.searchParams.delete("prikaz");
    window.history.replaceState(window.history.state, "", url);
  }

  return (
    <>
      <div className={styles.tabs} role="tablist" aria-label={t.plan.tabs}>
        {(["costs", "plan"] as const).map((key) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => choose(key)}>
            {key === "costs" ? t.plan.tabCosts : t.plan.tabPlan}
          </button>
        ))}
      </div>

      {/* On a computer there is no floating +: the same action as a button. */}
      <div className={`desk-only ${styles.deskAdd}`}>
        {tab === "plan" ? (
          <button type="button" className={`btn ${styles.deskAddButton}`} onClick={() => setAdding(true)}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                <path d="M12 5v14M5 12h14" />
              </svg>
            {t.plan.add}
          </button>
        ) : (
          <Link href={`/trosak/novi?putovanje=${tripId}`} className={`btn ${styles.deskAddButton}`}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                <path d="M12 5v14M5 12h14" />
              </svg>
            {t.trip.addCost}
          </Link>
        )}
      </div>

      <div role="tabpanel" hidden={tab !== "costs"}>
        {costs}
      </div>
      <div role="tabpanel" hidden={tab !== "plan"}>
        <TripPlan items={items} costIds={costIds} tripId={tripId} students={students} adding={adding} onAddingChange={setAdding} where={where} initialOpen={initialOpen} leftOut={leftOut} days={days} />
      </div>

      {tab === "plan" ? (
        <button type="button" className="add-cost" aria-label={t.plan.add} onClick={() => setAdding(true)}>
          +
        </button>
      ) : (
        <Link href={`/trosak/novi?putovanje=${tripId}`} className="add-cost" aria-label={t.trip.addCost}>
          +
        </Link>
      )}
    </>
  );
}
