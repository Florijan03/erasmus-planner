import { describe, expect, it } from "vitest";
import { changeTripParticipants, overview, type Cost, type Trip } from "@/plan";

const ME = "a-me";
const FRIEND = "b-friend";
const THIRD = "c-third";
const stay = { arrivesOn: "2026-09-02", departsOn: "2027-01-20" };

const sevilla: Trip = {
  id: "sevilla",
  createdBy: ME,
  name: "Sevilla",
  startsOn: "2026-11-13",
  endsOn: "2026-11-15",
  participantIds: [ME, FRIEND],
};
const base = {
  createdBy: ME,
  categoryId: "x",
  tripId: sevilla.id,
  recurrence: { kind: "one-off", month: "" } as const,
};
const apartment: Cost = {
  ...base,
  id: "apartment",
  name: "Apartman",
  amount: 30000,
  sharing: "shared",
  split: { mode: "equal", shares: [ME, FRIEND].map((studentId) => ({ studentId, value: null })) },
};
const car: Cost = {
  ...base,
  id: "car",
  name: "Auto",
  amount: 10000,
  sharing: "shared",
  split: { mode: "percent", shares: [{ studentId: ME, value: 7000 }, { studentId: FRIEND, value: 3000 }] },
};
const food: Cost = { ...base, id: "food", name: "Hrana", amount: 3000, sharing: "per-person" };
const friendsTicket: Cost = { ...base, id: "ticket", name: "Ulaznica", amount: 1500, sharing: "personal", createdBy: FRIEND };
const plan = { ...stay, trips: [sevilla], costs: [apartment, car, food, friendsTicket] };

function change(actor: string, participantIds: string[]) {
  const result = changeTripParticipants(plan, sevilla.id, actor, participantIds);
  if (!result.ok) throw new Error(result.reason);
  return result;
}

describe("adding a Participant to a Trip", () => {
  const result = change(ME, [ME, FRIEND, THIRD]);

  it("re-splits Shared Costs equally between everyone now on the Trip", () => {
    // €100 for the car three ways: the leftover cent goes to the first in stable order.
    expect(overview(result.plan, THIRD).total).toBe(10000 + 3333 + 3000);
    expect(overview(result.plan, ME).total).toBe(10000 + 3334 + 3000);
  });

  it("tells which Shared Costs had a custom split that was reset", () => {
    expect(result.resetCostIds).toEqual(["car"]);
  });

  it("makes Per-person Costs apply to the new Participant too", () => {
    const line = overview(result.plan, THIRD).costs.find((l) => l.cost.id === "food");
    expect(line?.myAmount).toBe(3000);
  });

  it("can turn a personal Trip into a shared one", () => {
    const solo = { ...sevilla, participantIds: [ME] };
    const r = changeTripParticipants({ ...plan, trips: [solo] }, solo.id, ME, [ME, FRIEND]);
    expect(r.ok).toBe(true);
  });
});

describe("a Participant leaving a Trip", () => {
  const result = change(FRIEND, [ME]);

  it("puts the leaving Participant's Personal Costs on the Trip in their Bin", () => {
    expect(result.binnedCostIds).toEqual(["ticket"]);
    const ticket = result.plan.costs.find((c) => c.id === "ticket");
    expect(ticket?.deletedBy).toBe(FRIEND);
  });

  it("stops Shared and Per-person Costs applying to them, and the rest is carried by those who stay", () => {
    expect(overview(result.plan, FRIEND).total).toBe(0);
    expect(overview(result.plan, ME).total).toBe(30000 + 10000 + 3000);
  });
});

describe("who may change the Participants", () => {
  it("lets the creator add and remove anyone, but not leave their own Trip", () => {
    expect(changeTripParticipants(plan, sevilla.id, ME, [ME]).ok).toBe(true);
    expect(changeTripParticipants(plan, sevilla.id, ME, [FRIEND])).toEqual({ ok: false, reason: "creator-stays" });
  });

  it("lets another Participant only leave", () => {
    expect(changeTripParticipants(plan, sevilla.id, FRIEND, [ME]).ok).toBe(true);
    expect(changeTripParticipants(plan, sevilla.id, FRIEND, [ME, FRIEND, THIRD])).toEqual({
      ok: false,
      reason: "not-allowed",
    });
  });
});
