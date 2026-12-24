import type { Cents } from "./money";
import { stayMonths, type IsoDate, type MonthKey } from "./months";
import { shareAmounts, type Split } from "./shares";
import type { Trip } from "./trips";

export type Recurrence =
  | { kind: "monthly"; startMonth: MonthKey | null; endMonth: MonthKey | null }
  | { kind: "one-off"; month: MonthKey };

export type Cost = {
  id: string;
  createdBy: string;
  name: string;
  amount: Cents;
  categoryId: string;
  recurrence: Recurrence; // a Trip's Costs are one-off and count in the Trip's start month
  tripId?: string | null;
  sharing: "personal" | "shared";
  split?: Split | null; // a Shared Cost's Participants and Shares
  note?: string | null;
};

export type StayPlan = {
  arrivesOn: IsoDate;
  departsOn: IsoDate;
  trips?: Trip[];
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

// The months of the stay a Cost counts in. A Trip's Costs all count in the
// month the Trip starts.
function costMonths(cost: Cost, months: MonthKey[], trips: Map<string, Trip>): MonthKey[] {
  if (cost.tripId) {
    const start = trips.get(cost.tripId)?.startsOn.slice(0, 7);
    return start && months.includes(start) ? [start] : [];
  }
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
  const trips = new Map((plan.trips ?? []).map((t) => [t.id, t]));
  const perMonth = new Map(months.map((m) => [m, 0]));
  const costs: CostLine[] = [];
  const outsideStay: string[] = [];

  for (const cost of plan.costs) {
    const amount = myAmount(cost, viewerId);
    if (amount === null) continue;

    const counted = costMonths(cost, months, trips);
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

type CategoryGroup = { categoryId: string; total: Cents; costs: CostLine[] };

// Lines grouped by Category: biggest Category first, biggest Cost first within it.
function byCategory(lines: CostLine[]): CategoryGroup[] {
  const groups = new Map<string, CostLine[]>();
  for (const line of lines) {
    groups.set(line.cost.categoryId, [...(groups.get(line.cost.categoryId) ?? []), line]);
  }
  return [...groups]
    .map(([categoryId, group]) => ({
      categoryId,
      total: group.reduce((sum, line) => sum + line.myAmount, 0),
      costs: group.sort((a, b) => b.myAmount - a.myAmount),
    }))
    .sort((a, b) => b.total - a.total);
}

export type MonthView = {
  month: MonthKey;
  total: Cents;
  categories: CategoryGroup[];
  trips: { trip: Trip; total: Cents }[]; // the "Putovanja" row
};

// One month of the viewing Student's plan: their Erasmus Stay Costs by
// Category, and the Trips that start this month as their own row.
export function monthView(plan: StayPlan, viewerId: string, month: MonthKey): MonthView {
  const lines = overview(plan, viewerId).costs.filter((line) => line.months.includes(month));
  const categories = byCategory(lines.filter((line) => !line.cost.tripId));
  const trips = (plan.trips ?? [])
    .map((trip) => ({
      trip,
      total: lines
        .filter((line) => line.cost.tripId === trip.id)
        .reduce((sum, line) => sum + line.myAmount, 0),
      counted: lines.some((line) => line.cost.tripId === trip.id),
    }))
    .filter((t) => t.counted)
    .sort((a, b) => (a.trip.startsOn < b.trip.startsOn ? -1 : 1))
    .map(({ trip, total }) => ({ trip, total }));

  const total =
    categories.reduce((sum, c) => sum + c.total, 0) + trips.reduce((sum, t) => sum + t.total, 0);
  return { month, total, categories, trips };
}

export type TripView = {
  trip: Trip;
  month: MonthKey; // the month the Trip's Costs count in
  categories: CategoryGroup[];
  total: Cents; // the whole Trip
  myTotal: Cents; // my part of it
};

// A Trip's Costs by Category, its total and the viewing Student's part.
export function tripView(plan: StayPlan, viewerId: string, tripId: string): TripView {
  const trip = (plan.trips ?? []).find((t) => t.id === tripId);
  if (!trip) throw new Error(`Unknown Trip ${tripId}`);
  const lines = overview(plan, viewerId).costs.filter((line) => line.cost.tripId === tripId);
  return {
    trip,
    month: trip.startsOn.slice(0, 7),
    categories: byCategory(lines),
    total: lines.reduce((sum, line) => sum + line.cost.amount, 0),
    myTotal: lines.reduce((sum, line) => sum + line.myAmount, 0),
  };
}
