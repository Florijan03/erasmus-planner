import type { Cost, StayPlan } from "./overview";
import type { Trip } from "./trips";

export type ParticipantChange =
  | { ok: false; reason: "not-allowed" | "creator-stays" }
  | {
      ok: true;
      plan: StayPlan; // the plan after the change
      resetCostIds: string[]; // Shared Costs whose custom split went back to equal
      binnedCostIds: string[]; // leaving Participants' Personal Costs, now in their Bin
    };

// Changes who is on a Trip. The creator adds and removes anyone but always
// stays; anyone else may only leave. Afterwards every Shared Cost on the Trip
// is split equally between the new Participants, Per-person Costs follow them,
// and a leaving Participant's Personal Costs on the Trip go to their Bin.
export function changeTripParticipants(
  plan: StayPlan,
  tripId: string,
  actorId: string,
  participantIds: string[],
  at: string = new Date().toISOString(),
): ParticipantChange {
  const trip = (plan.trips ?? []).find((t) => t.id === tripId && !t.deletedAt);
  if (!trip) return { ok: false, reason: "not-allowed" };
  const next = participantIds.filter((id, i) => participantIds.indexOf(id) === i);

  if (!next.includes(trip.createdBy)) return { ok: false, reason: "creator-stays" };
  if (actorId !== trip.createdBy) {
    const leavingOnly =
      trip.participantIds.includes(actorId) &&
      !next.includes(actorId) &&
      next.length === trip.participantIds.length - 1 &&
      next.every((id) => trip.participantIds.includes(id));
    if (!leavingOnly) return { ok: false, reason: "not-allowed" };
  }

  const leaving = trip.participantIds.filter((id) => !next.includes(id));
  const resetCostIds: string[] = [];
  const binnedCostIds: string[] = [];

  const costs = plan.costs.map((cost): Cost => {
    if (cost.tripId !== tripId || cost.deletedAt) return cost;
    if (cost.sharing === "shared") {
      if (cost.split && cost.split.mode !== "equal") resetCostIds.push(cost.id);
      return {
        ...cost,
        split: { mode: "equal", shares: next.map((studentId) => ({ studentId, value: null })) },
      };
    }
    if (cost.sharing === "personal" && leaving.includes(cost.createdBy)) {
      binnedCostIds.push(cost.id);
      return { ...cost, deletedAt: at, deletedBy: cost.createdBy, deletedWith: null };
    }
    return cost;
  });

  const trips = (plan.trips ?? []).map((t): Trip => (t.id === tripId ? { ...t, participantIds: next } : t));
  return { ok: true, plan: { ...plan, trips, costs }, resetCostIds, binnedCostIds };
}
