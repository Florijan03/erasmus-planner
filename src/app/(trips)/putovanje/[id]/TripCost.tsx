"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from "react";
import { CostForm } from "@/app/(costs)/trosak/CostForm";
import { Sheet } from "@/components/CostSheet";
import { useI18n } from "@/i18n/I18n";
import { builtInCategoryName } from "@/i18n/builtInCategories";
import { planKindCategory, stayMonths, type Category, type Language, type PlanItem, type Trip } from "@/plan";

type Prefill = { name?: string; note?: string; url?: string; categoryId?: string; planItemId?: string };

// A Trip's new Cost opens over the Trip itself (a sheet from the bottom on a
// phone, a panel down the right on a computer), so the Trip stays where it
// is: saved, the sheet goes and the new row lights up in the Trip's list.
type Opener = { open: (prefill?: Prefill) => void; openFor: (item: PlanItem) => void };
const Open = createContext<Opener>({ open: () => {}, openFor: () => {} });

export const useTripCost = () => useContext(Open);

export function TripCostProvider({
  trip,
  stay,
  categories,
  viewerId,
  children,
}: {
  trip: Trip;
  stay: { arrivesOn: string; departsOn: string; students: { id: string; name: string }[] };
  categories: Category[];
  viewerId: string;
  children: ReactNode;
}) {
  const { lang, t } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState<{ prefill?: Prefill; at: number } | null>(null);
  // Not found open on coming back to the Trip.
  useLayoutEffect(() => () => setOpen(null), []);

  function done(created?: string) {
    setOpen(null);
    router.refresh();
    if (created) lightUp(created);
  }

  return (
    <Open.Provider
      value={{
        open: (prefill) => setOpen({ prefill, at: Date.now() }),
        openFor: (item) => setOpen({ prefill: itemPrefill(item, categories, lang), at: Date.now() }),
      }}
    >
      {children}
      {open && (
        <Sheet label={t.costForm.tripTitle(trip.name)} side onClose={() => setOpen(null)}>
          <h2 className="title sheet-title">{t.costForm.tripTitle(trip.name)}</h2>
          <CostForm
            key={open.at}
            stay={{ ...stay, months: stayMonths(stay.arrivesOn, stay.departsOn) }}
            categories={categories}
            students={stay.students}
            viewerId={viewerId}
            trip={trip}
            prefill={open.prefill}
            onDone={done}
          />
        </Sheet>
      )}
    </Open.Provider>
  );
}

// The new row, once the Trip's list has it: a short wash of the Trip's colour.
function lightUp(costId: string) {
  let tries = 0;
  const look = () => {
    const row = document.querySelector<HTMLElement>(`[data-cost="${CSS.escape(costId)}"]`);
    if (row) {
      row.classList.remove("row-flash");
      void row.offsetWidth;
      row.classList.add("row-flash");
      row.scrollIntoView({ block: "nearest", behavior: "smooth" });
    } else if (++tries < 30) setTimeout(look, 100);
  };
  look();
}

// A plan item's Cost starts with its name, note and link, in the Built-in
// Trip Category for its kind.
function itemPrefill(item: PlanItem, categories: Category[], lang: Language): Prefill {
  const kind = planKindCategory(item.kind);
  const categoryId = kind
    ? categories.find((c) => c.kind === "built-in" && c.name === builtInCategoryName(kind, lang))?.id
    : undefined;
  return { name: item.name, note: item.note ?? undefined, url: item.url ?? undefined, categoryId, planItemId: item.id };
}

// "Dodaj trošak putovanja" anywhere on the Trip's screen.
export function AddTripCost({ className, label, children }: { className: string; label?: string; children: ReactNode }) {
  const { open } = useTripCost();
  return (
    <button type="button" className={className} aria-label={label} onClick={() => open()}>
      {children}
    </button>
  );
}
