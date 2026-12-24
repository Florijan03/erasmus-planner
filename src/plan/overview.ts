import type { Cents } from "./money";
import { stayMonths, type IsoDate, type MonthKey } from "./months";
import { shareAmounts, type Split } from "./shares";

export type Recurrence =
  | { kind: "monthly"; startMonth: MonthKey | null; endMonth: MonthKey | null }
  | { kind: "one-off"; month: MonthKey };

export type Cost = {
  id: string;
  createdBy: string;
  name: string;
  amount: Cents;
  categoryId: string;
  recurrence: Recurrence;
  sharing: "personal" | "shared";
  split?: Split | null; // a Shared Cost's Participants and Shares
  note?: string | null;
};

export type StayPlan = {
  arrivesOn: IsoDate;
  departsOn: IsoDate;
  costs: Cost[];
};

export type CostLine = {
  cost: Cost;
  myAmount: Cents; // per month it counts in
  months: MonthKey[];
  total: Cents; // for the whole Erasmus Stay
};

export type Overview = {
  total: Cents;
  months: { month: MonthKey; total: Cents }[];
  costs: CostLine[];
  outsideStay: string[]; // ids of Costs that fall in no month of the stay
};

// The Students who take part in a Cost: its owner, or a Shared Cost's Participants.
export function participantsOf(cost: Cost): string[] {
  return cost.sharing === "shared" && cost.split
    ? cost.split.shares.map((s) => s.studentId)
    : [cost.createdBy];
}

// What the viewing Student pays of a Cost, each time it counts, or null when
// it isn't theirs. A Personal Cost is all its owner's; of a Shared Cost each
// Participant pays their Share.
function myAmount(cost: Cost, viewerId: string): Cents | null {
  if (cost.sharing === "shared" && cost.split) {
    return shareAmounts(cost.amount, cost.split).find((s) => s.studentId === viewerId)?.amount ?? null;
  }
  return cost.createdBy === viewerId ? cost.amount : null;
}

// Any Participant can edit a Cost; only the Student who created it can delete it.
export function canEditCost(cost: Cost, viewerId: string): boolean {
  return cost.createdBy === viewerId || participantsOf(cost).includes(viewerId);
}

export function canDeleteCost(cost: Cost, viewerId: string): boolean {
  return cost.createdBy === viewerId;
}

// The months of the stay a Cost counts in.
function costMonths(cost: Cost, months: MonthKey[]): MonthKey[] {
  const r = cost.recurrence;
  if (r.kind === "one-off") return months.includes(r.month) ? [r.month] : [];
  return months.filter(
    (m) => (!r.startMonth || m >= r.startMonth) && (!r.endMonth || m <= r.endMonth),
  );
}

// The viewing Student's numbers for an Erasmus Stay: the total for the whole
// stay, the total for each month, and the Costs behind them.
export function overview(plan: StayPlan, viewerId: string): Overview {
  const months = stayMonths(plan.arrivesOn, plan.departsOn);
  const perMonth = new Map(months.map((m) => [m, 0]));
  const costs: CostLine[] = [];
  const outsideStay: string[] = [];

  for (const cost of plan.costs) {
    const amount = myAmount(cost, viewerId);
    if (amount === null) continue;

    const counted = costMonths(cost, months);
    if (counted.length === 0) outsideStay.push(cost.id);
    for (const m of counted) perMonth.set(m, perMonth.get(m)! + amount);
    costs.push({ cost, myAmount: amount, months: counted, total: amount * counted.length });
  }

  return {
    total: costs.reduce((sum, line) => sum + line.total, 0),
    months: months.map((month) => ({ month, total: perMonth.get(month)! })),
    costs,
    outsideStay,
  };
}

export type MonthView = {
  month: MonthKey;
  total: Cents;
  categories: { categoryId: string; total: Cents; costs: CostLine[] }[];
};

// One month of the viewing Student's plan, grouped by Category: biggest
// Category first, and the biggest Cost first within it.
export function monthView(plan: StayPlan, viewerId: string, month: MonthKey): MonthView {
  const groups = new Map<string, CostLine[]>();
  for (const line of overview(plan, viewerId).costs) {
    if (!line.months.includes(month)) continue;
    groups.set(line.cost.categoryId, [...(groups.get(line.cost.categoryId) ?? []), line]);
  }

  const categories = [...groups].map(([categoryId, lines]) => ({
    categoryId,
    total: lines.reduce((sum, line) => sum + line.myAmount, 0),
    costs: lines.sort((a, b) => b.myAmount - a.myAmount),
  }));
  categories.sort((a, b) => b.total - a.total);

  return { month, total: categories.reduce((sum, c) => sum + c.total, 0), categories };
}
