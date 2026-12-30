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
// a computer, a button on the line of the tab's progress bar).
export function TripTabs({
  initial,
  costs,
  costsTotal,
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
  costsTotal: string; // my part, on the Troškovi tab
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
  const done = items.filter((item) => item.status === "done").length;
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
            {/* What each holds: my part of the Costs, how much of the plan is done. */}
            <span className={styles.tabCount}>{key === "costs" ? costsTotal : `${done}/${items.length}`}</span>
          </button>
        ))}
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
