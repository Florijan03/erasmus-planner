import type { Viewer } from "./categories";
import { canDeleteCost, canSeeCost, type Cost, type StayPlan } from "./overview";
import { canDeleteTrip, type Trip } from "./trips";

export type BinItem = { cost: Cost } | { trip: Trip };

export type BinContents = {
  trips: { trip: Trip; costs: Cost[] }[]; // with the Costs deleted together with each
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
    costs: binned.filter((c) => c.deletedWith !== "trip"),
  };
}

export type RestoreCheck =
  | { ok: true; costIds?: string[] }
  | { ok: false; reason: "not-allowed" }
  | { ok: false; reason: "trip-in-bin"; tripId: string };

// Whether something can come back from the Bin. A Trip brings back the Costs
// deleted with it; a single Cost of a Trip that is still in the Bin can't come
// back on its own: the whole Trip has to.
export function restoreCheck(plan: StayPlan, viewer: Viewer, item: BinItem): RestoreCheck {
  const trips = plan.trips ?? [];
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
  return "trip" in item ? canDeleteTrip(item.trip, viewerId) : canDeleteCost(item.cost, viewerId);
}
