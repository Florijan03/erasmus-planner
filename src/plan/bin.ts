import { canDeleteCategory, canSeeCategory, type Category, type Viewer } from "./categories";
import { canDeleteCost, canSeeCost, type Cost, type StayPlan } from "./overview";
import { canDeleteTrip, type Trip } from "./trips";

export type BinItem = { cost: Cost } | { trip: Trip } | { category: Category };

export type BinContents = {
  trips: { trip: Trip; costs: Cost[] }[]; // with the Costs deleted together with each
  categories: { category: Category; costs: Cost[] }[];
  costs: Cost[]; // deleted on their own
};

// Who sees something in the Bin: whoever deleted it, everyone who takes part
// in it, and the Admin.
function seesTrip(trip: Trip, viewer: Viewer) {
  return (
    viewer.isAdmin ||
    trip.deletedBy === viewer.id ||
    trip.createdBy === viewer.id ||
    trip.participantIds.includes(viewer.id)
  );
}

function seesCategory(category: Category, viewer: Viewer) {
  return viewer.isAdmin || category.deletedBy === viewer.id || canSeeCategory(category, viewer.id);
}

function seesCost(cost: Cost, viewer: Viewer, trips: Trip[]) {
  return viewer.isAdmin || cost.deletedBy === viewer.id || canSeeCost(cost, viewer.id, trips);
}

// What the viewing Student finds in their Bin.
export function binContents(plan: StayPlan, viewer: Viewer): BinContents {
  const trips = plan.trips ?? [];
  const binned = plan.costs.filter((c) => c.deletedAt && seesCost(c, viewer, trips));
  return {
    trips: trips
      .filter((trip) => trip.deletedAt && seesTrip(trip, viewer))
      .map((trip) => ({
        trip,
        costs: binned.filter((c) => c.tripId === trip.id && c.deletedWith === "trip"),
      })),
    categories: (plan.categories ?? [])
      .filter((category) => category.deletedAt && seesCategory(category, viewer))
      .map((category) => ({
        category,
        // A Participant of a Shared Category sees every Cost that went with it.
        costs: plan.costs.filter(
          (c) => c.categoryId === category.id && c.deletedAt && c.deletedWith === "category",
        ),
      })),
    costs: binned.filter((c) => !c.deletedWith),
  };
}

export type RestoreCheck =
  | { ok: true; costIds?: string[] }
  | { ok: false; reason: "not-allowed" }
  | { ok: false; reason: "trip-in-bin"; tripId: string }
  | { ok: false; reason: "category-in-bin"; categoryId: string };

// Whether something can come back from the Bin. A Trip brings back the Costs
// deleted with it; a single Cost of a Trip that is still in the Bin can't come
// back on its own: the whole Trip has to.
export function restoreCheck(plan: StayPlan, viewer: Viewer, item: BinItem): RestoreCheck {
  const trips = plan.trips ?? [];
  if ("category" in item) {
    if (!seesCategory(item.category, viewer)) return { ok: false, reason: "not-allowed" };
    const costIds = plan.costs
      .filter((c) => c.categoryId === item.category.id && c.deletedAt && c.deletedWith === "category")
      .map((c) => c.id);
    return { ok: true, costIds };
  }
  if ("trip" in item) {
    if (!seesTrip(item.trip, viewer)) return { ok: false, reason: "not-allowed" };
    const costIds = plan.costs
      .filter((c) => c.tripId === item.trip.id && c.deletedAt && c.deletedWith === "trip")
      .map((c) => c.id);
    return { ok: true, costIds };
  }
  if (!seesCost(item.cost, viewer, trips)) return { ok: false, reason: "not-allowed" };
  const trip = trips.find((t) => t.id === item.cost.tripId);
  if (trip?.deletedAt) return { ok: false, reason: "trip-in-bin", tripId: trip.id };
  const category = (plan.categories ?? []).find((c) => c.id === item.cost.categoryId);
  if (category?.deletedAt) return { ok: false, reason: "category-in-bin", categoryId: category.id };
  return { ok: true };
}

// Only the creator of a Cost or Trip sends it to the Bin, or removes it for good.
export function canBinCost(cost: Cost, viewerId: string): boolean {
  return canDeleteCost(cost, viewerId);
}

export function canBinTrip(trip: Trip, viewerId: string): boolean {
  return canDeleteTrip(trip, viewerId);
}

export function canPurge(item: BinItem, viewerId: string): boolean {
  if ("category" in item) return item.category.ownerId === viewerId;
  return "trip" in item ? canDeleteTrip(item.trip, viewerId) : canDeleteCost(item.cost, viewerId);
}

export type CategoryDeletion =
  | { ok: false; reason: "not-allowed" }
  | { ok: true; plan: StayPlan; binnedCostIds: string[] };

// Sends a Personal or Shared Category to the Bin together with every Cost in
// it, also other Participants' Costs. Only its creator may; "Ostalo" never goes.
export function binCategory(
  plan: StayPlan,
  categoryId: string,
  actorId: string,
  at: string = new Date().toISOString(),
): CategoryDeletion {
  const category = (plan.categories ?? []).find((c) => c.id === categoryId && !c.deletedAt);
  if (!category || category.kind === "built-in" || !canDeleteCategory(category, { id: actorId, isAdmin: false })) {
    return { ok: false, reason: "not-allowed" };
  }
  const binnedCostIds: string[] = [];
  const costs = plan.costs.map((cost): Cost => {
    if (cost.categoryId !== categoryId || cost.deletedAt) return cost;
    binnedCostIds.push(cost.id);
    return { ...cost, deletedAt: at, deletedBy: actorId, deletedWith: "category" };
  });
  const categories = (plan.categories ?? []).map((c): Category =>
    c.id === categoryId ? { ...c, deletedAt: at, deletedBy: actorId } : c,
  );
  return { ok: true, plan: { ...plan, categories, costs }, binnedCostIds };
}
