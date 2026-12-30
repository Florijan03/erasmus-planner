import type { Cents } from "./money";
import { stayMonths, type IsoDate, type MonthKey } from "./months";
import type { Category } from "./categories";
import { shareAmounts, type Split } from "./shares";
import type { Trip } from "./trips";

export type Recurrence =
  | { kind: "monthly"; startMonth: MonthKey | null; endMonth: MonthKey | null }
  | { kind: "one-off"; month: MonthKey };

export type Cost = {
  id: string;
  createdBy: string;
  name: string; // a Cost without a name of its own is called after its Category
  named?: boolean; // false when the Student left the name empty
  amount: Cents;
  categoryId: string;
  recurrence: Recurrence; // a Trip's Costs are one-off and count in the Trip's start month
  tripId?: string | null;
  // Personal: one Student's. Shared: split into Shares. Per-person (Trips
  // only): every Trip Participant carries the full amount.
  sharing: "personal" | "shared" | "per-person";
  split?: Split | null; // a Shared Cost's Participants and Shares
  isPrivate?: boolean; // a Personal Cost on a shared Trip that only its owner sees
  deletedAt?: string | null; // in the Bin since
  deletedBy?: string | null;
  deletedWith?: "trip" | "category" | null; // went to the Bin together with its Trip or Category
  note?: string | null;
  url?: string | null; // a web address, e.g. the booking or the listing
};

export type StayPlan = {
  arrivesOn: IsoDate;
  departsOn: IsoDate;
  trips?: Trip[];
  categories?: Category[]; // needed only for the Bin and deleting Categories
  costs: Cost[];
  payments?: Payment[]; // what the viewing Student has paid
};

// A Cost ticked as paid by the viewing Student: a Monthly Cost for one month,
// a One-off Cost (every Trip Cost too) once, with no month.
export type Payment = { costId: string; month: MonthKey | null };

// The month a payment of a Cost is kept under when it counts in `month`.
export function paymentMonth(cost: Cost, month: MonthKey): MonthKey | null {
  return !cost.tripId && cost.recurrence.kind === "monthly" ? month : null;
}

// Whether the viewing Student has paid their part of a Cost in a month it counts in.
export function isPaid(plan: StayPlan, cost: Cost, month: MonthKey): boolean {
  const kept = paymentMonth(cost, month);
  return (plan.payments ?? []).some((p) => p.costId === cost.id && p.month === kept);
}

// Which month a Monthly Cost is ticked for when it is opened without one
// (from the list of Costs): this month while it counts in it, else the first
// month before the stay, the last after it. `today` is a date ("2026-10-14").
export function monthToTick(months: MonthKey[], today: IsoDate): MonthKey | null {
  const now = today.slice(0, 7);
  if (months.length === 0) return null;
  if (months.includes(now)) return now;
  return now < months[0] ? months[0] : months[months.length - 1];
}

export type CostLine = {
  cost: Cost;
  myAmount: Cents; // per month it counts in
  months: MonthKey[];
  total: Cents; // for the whole Erasmus Stay
};

export type Overview = {
  total: Cents;
  paid: Cents; // of the total, what the Student has ticked as paid
  averagePerMonth: Cents; // the total spread over the stay's months
  months: { month: MonthKey; total: Cents; paid: Cents }[];
  costs: CostLine[];
  outsideStay: string[]; // ids of Costs that fall in no month of the stay
};

type Trips = Map<string, Trip> | Trip[];

function tripOf(cost: Cost, trips: Trips): Trip | undefined {
  if (!cost.tripId) return undefined;
  return Array.isArray(trips) ? trips.find((t) => t.id === cost.tripId) : trips.get(cost.tripId);
}

// The Students who carry a Cost: its owner, a Shared Cost's Participants, or
// everyone on the Trip for a Per-person Cost.
export function participantsOf(cost: Cost, trips: Trips = []): string[] {
  if (cost.sharing === "shared" && cost.split) return cost.split.shares.map((s) => s.studentId);
  if (cost.sharing === "per-person") return tripOf(cost, trips)?.participantIds ?? [];
  return [cost.createdBy];
}

// What the viewing Student pays of a Cost, each time it counts, or null when
// it isn't theirs. A Personal Cost is all its owner's; of a Shared Cost each
// Participant pays their Share; a Per-person Cost is paid in full by each.
function myAmount(cost: Cost, viewerId: string, trips: Trips): Cents | null {
  if (cost.sharing === "shared" && cost.split) {
    return shareAmounts(cost.amount, cost.split).find((s) => s.studentId === viewerId)?.amount ?? null;
  }
  if (cost.sharing === "per-person") {
    return participantsOf(cost, trips).includes(viewerId) ? cost.amount : null;
  }
  return cost.createdBy === viewerId ? cost.amount : null;
}

// On a Trip, every Participant sees every Cost except other people's Private
// Costs. Elsewhere a Cost is seen by those who carry it.
export function canSeeCost(cost: Cost, viewerId: string, trips: Trips = []): boolean {
  if (cost.createdBy === viewerId) return true;
  const trip = tripOf(cost, trips);
  if (trip?.participantIds.includes(viewerId)) return !cost.isPrivate;
  return participantsOf(cost, trips).includes(viewerId);
}

// Anyone who carries a Shared or Per-person Cost can edit it; a Personal Cost
// only its owner. Only the Student who created a Cost can delete it.
export function canEditCost(cost: Cost, viewerId: string, trips: Trips = []): boolean {
  if (cost.createdBy === viewerId) return true;
  return cost.sharing !== "personal" && participantsOf(cost, trips).includes(viewerId);
}

export function canDeleteCost(cost: Cost, viewerId: string): boolean {
  return cost.createdBy === viewerId;
}

// The months of the stay a Cost counts in. A Trip's Costs all count in the
// month the Trip starts, and in none while it has no dates.
function costMonths(cost: Cost, months: MonthKey[], trips: Map<string, Trip>): MonthKey[] {
  if (cost.tripId) {
    const start = trips.get(cost.tripId)?.startsOn?.slice(0, 7);
    return start && months.includes(start) ? [start] : [];
  }
  const r = cost.recurrence;
  if (r.kind === "one-off") return months.includes(r.month) ? [r.month] : [];
  return months.filter(
    (m) => (!r.startMonth || m >= r.startMonth) && (!r.endMonth || m <= r.endMonth),
  );
}

// The Trips that are not in the Bin.
export function liveTrips(plan: StayPlan): Trip[] {
  return (plan.trips ?? []).filter((t) => !t.deletedAt);
}

// The viewing Student's numbers for an Erasmus Stay: the total for the whole
// stay, the total for each month, and the Costs behind them.
export function overview(plan: StayPlan, viewerId: string): Overview {
  const months = stayMonths(plan.arrivesOn, plan.departsOn);
  const trips = new Map(liveTrips(plan).map((t) => [t.id, t]));
  const perMonth = new Map(months.map((m) => [m, 0]));
  const paidPerMonth = new Map(months.map((m) => [m, 0]));
  const costs: CostLine[] = [];
  const outsideStay: string[] = [];

  for (const cost of plan.costs) {
    // Things in the Bin count nowhere, and neither do the Costs of a binned Trip.
    if (cost.deletedAt || (cost.tripId && !trips.has(cost.tripId))) continue;
    const amount = myAmount(cost, viewerId, trips);
    if (amount === null) continue;

    const counted = costMonths(cost, months, trips);
    // A Trip without dates counts nowhere yet, and isn't outside the stay.
    const undated = cost.tripId && !trips.get(cost.tripId)!.startsOn;
    if (counted.length === 0 && !undated) outsideStay.push(cost.id);
    for (const m of counted) {
      perMonth.set(m, perMonth.get(m)! + amount);
      if (isPaid(plan, cost, m)) paidPerMonth.set(m, paidPerMonth.get(m)! + amount);
    }
    costs.push({ cost, myAmount: amount, months: counted, total: amount * counted.length });
  }

  const total = costs.reduce((sum, line) => sum + line.total, 0);
  return {
    total,
    paid: [...paidPerMonth.values()].reduce((sum, paid) => sum + paid, 0),
    averagePerMonth: months.length ? Math.round(total / months.length) : 0,
    months: months.map((month) => ({ month, total: perMonth.get(month)!, paid: paidPerMonth.get(month)! })),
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
  paid: Cents;
  categories: (CategoryGroup & { paid: Cents })[];
  trips: { trip: Trip; total: Cents; paid: Cents }[]; // the "Putovanja" row
};

// One month of the viewing Student's plan: their Erasmus Stay Costs by
// Category, and the Trips that start this month as their own row.
export function monthView(plan: StayPlan, viewerId: string, month: MonthKey): MonthView {
  const lines = overview(plan, viewerId).costs.filter((line) => line.months.includes(month));
  const paidOf = (group: CostLine[]) =>
    group.filter((line) => isPaid(plan, line.cost, month)).reduce((sum, line) => sum + line.myAmount, 0);
  const categories = byCategory(lines.filter((line) => !line.cost.tripId)).map((c) => ({ ...c, paid: paidOf(c.costs) }));
  const trips = liveTrips(plan)
    .map((trip) => {
      const own = lines.filter((line) => line.cost.tripId === trip.id);
      return { trip, total: own.reduce((sum, line) => sum + line.myAmount, 0), paid: paidOf(own), counted: own.length > 0 };
    })
    .filter((t) => t.counted)
    .sort((a, b) => ((a.trip.startsOn ?? "") < (b.trip.startsOn ?? "") ? -1 : 1))
    .map(({ trip, total, paid }) => ({ trip, total, paid }));

  const sum = (parts: { total: Cents; paid: Cents }[], key: "total" | "paid") =>
    parts.reduce((all, part) => all + part[key], 0);
  return {
    month,
    total: sum(categories, "total") + sum(trips, "total"),
    paid: sum(categories, "paid") + sum(trips, "paid"),
    categories,
    trips,
  };
}

export type TripView = {
  trip: Trip;
  month: MonthKey | null; // the month the Trip's Costs count in; none without dates
  categories: CategoryGroup[];
  total: Cents; // the whole Trip
  myTotal: Cents; // my part of it
  myPaid: Cents; // of my part, what I have ticked as paid
};

// A Trip's Costs by Category, its total and the viewing Student's part. It
// lists every Cost the Student can see on the Trip, including other
// Participants' Personal Costs, which count nothing towards the Student's part.
export function tripView(plan: StayPlan, viewerId: string, tripId: string): TripView {
  const trip = liveTrips(plan).find((t) => t.id === tripId);
  if (!trip) throw new Error(`Unknown or binned Trip ${tripId}`);
  const months = stayMonths(plan.arrivesOn, plan.departsOn);
  const trips = [trip];

  const lines = plan.costs
    .filter((cost) => cost.tripId === tripId && !cost.deletedAt && canSeeCost(cost, viewerId, trips))
    .map((cost): CostLine => {
      const amount = myAmount(cost, viewerId, trips) ?? 0;
      const counted = costMonths(cost, months, new Map([[trip.id, trip]]));
      return { cost, myAmount: amount, months: counted, total: amount * counted.length };
    });

  // The whole Trip: a Per-person Cost counts once for every Participant.
  const wholeAmount = (cost: Cost) =>
    cost.sharing === "per-person" ? cost.amount * trip.participantIds.length : cost.amount;

  return {
    trip,
    month: trip.startsOn?.slice(0, 7) ?? null,
    categories: byCategory(lines),
    total: lines.reduce((sum, line) => sum + wholeAmount(line.cost), 0),
    myTotal: lines.reduce((sum, line) => sum + line.myAmount, 0),
    myPaid: lines
      .filter((line) => (plan.payments ?? []).some((p) => p.costId === line.cost.id && p.month === null))
      .reduce((sum, line) => sum + line.myAmount, 0),
  };
}

// Letters folded for searching: case, and Croatian letters (č, ć, đ, š, ž).
function fold(text: string) {
  return text.toLowerCase().replace(/đ/g, "d").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export type CostFilter = {
  query?: string;
  categoryId?: string;
  sharing?: "shared" | "mine"; // shared with others, or only mine
};

// The Costs that match a search in My Costs.
export function filterCostLines(lines: CostLine[], filter: CostFilter): CostLine[] {
  const query = fold(filter.query?.trim() ?? "");
  return lines.filter(
    ({ cost }) =>
      (!query || fold(cost.name).includes(query)) &&
      (!filter.categoryId || cost.categoryId === filter.categoryId) &&
      (!filter.sharing || (filter.sharing === "shared") === (cost.sharing !== "personal")),
  );
}

// The Costs that go along when a Student copies a Trip: the shared and
// Per-person ones and the Student's own, never other people's own Costs
// or anything in the Bin.
export function tripCostsToCopy(plan: StayPlan, tripId: string, viewerId: string): Cost[] {
  return plan.costs.filter(
    (c) => c.tripId === tripId && !c.deletedAt && (c.sharing !== "personal" || c.createdBy === viewerId),
  );
}

export type ExportRow = {
  month: MonthKey;
  categoryId: string;
  name: string;
  sharing: Cost["sharing"];
  tripName: string | null;
  amount: Cents; // my part
};

// The plan as rows for a spreadsheet: every Cost in every month it counts in,
// with the viewing Student's amount. They add up to the overview's total.
export function exportRows(plan: StayPlan, viewerId: string): ExportRow[] {
  const { months, costs } = overview(plan, viewerId);
  const tripName = new Map(liveTrips(plan).map((t) => [t.id, t.name]));
  const row = (month: MonthKey, line: CostLine): ExportRow => ({
    month,
    categoryId: line.cost.categoryId,
    name: line.cost.name,
    sharing: line.cost.sharing,
    tripName: line.cost.tripId ? (tripName.get(line.cost.tripId) ?? null) : null,
    amount: line.myAmount,
  });
  return months.flatMap(({ month }) => {
    const view = monthView(plan, viewerId, month);
    const stayRows = view.categories.flatMap((c) => c.costs.map((line) => row(month, line)));
    const tripRows = costs
      .filter((line) => line.cost.tripId && line.months.includes(month))
      .map((line) => row(month, line));
    return [...stayRows, ...tripRows];
  });
}

// How many of my Costs each Category holds, and my part of them for the whole stay.
export function categoryUsage(plan: StayPlan, viewerId: string): Record<string, { count: number; total: Cents }> {
  const usage: Record<string, { count: number; total: Cents }> = {};
  for (const line of overview(plan, viewerId).costs) {
    const u = (usage[line.cost.categoryId] ??= { count: 0, total: 0 });
    u.count += 1;
    u.total += line.total;
  }
  return usage;
}

// Gives each Cost without a name of its own its Category's name, so it reads
// like any other; renaming or changing the Category renames it too.
export function nameUnnamedCosts(costs: Cost[], categoryName: (id: string) => string): Cost[] {
  return costs.map((cost) => (cost.named === false ? { ...cost, name: categoryName(cost.categoryId) } : cost));
}

export type CostDetails = {
  cost: Cost;
  trip: Trip | null;
  myAmount: Cents; // each time it counts; 0 for someone else's Cost on my Trip
  months: MonthKey[]; // of the stay, that it counts in
  total: Cents; // my part for the whole stay
  whole: Cents; // everyone together; a Per-person Cost once per Participant
  shares: { studentId: string; amount: Cents }[]; // what each Student carries
  canEdit: boolean;
  canBin: boolean;
};

// Everything about one Cost the viewing Student can see, for looking at it
// before editing; null when they can't see it or it is in the Bin.
export function costDetails(plan: StayPlan, viewerId: string, costId: string): CostDetails | null {
  const trips = liveTrips(plan);
  const cost = plan.costs.find((c) => c.id === costId);
  if (!cost || cost.deletedAt || !canSeeCost(cost, viewerId, trips)) return null;
  const trip = cost.tripId ? (trips.find((t) => t.id === cost.tripId) ?? null) : null;
  if (cost.tripId && !trip) return null;

  const months = costMonths(cost, stayMonths(plan.arrivesOn, plan.departsOn), new Map(trips.map((t) => [t.id, t])));
  const amount = myAmount(cost, viewerId, trips) ?? 0;
  const shares =
    cost.sharing === "shared" && cost.split
      ? shareAmounts(cost.amount, cost.split)
      : participantsOf(cost, trips).map((studentId) => ({ studentId, amount: cost.amount }));
  return {
    cost,
    trip,
    myAmount: amount,
    months,
    total: amount * months.length,
    whole: shares.reduce((sum, s) => sum + s.amount, 0),
    shares,
    canEdit: canEditCost(cost, viewerId, trips),
    canBin: canDeleteCost(cost, viewerId),
  };
}
