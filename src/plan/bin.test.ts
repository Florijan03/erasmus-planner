import { describe, expect, it } from "vitest";
import {
  binContents,
  canBinCost,
  canBinTrip,
  canPurge,
  monthView,
  overview,
  restoreCheck,
  tripView,
  type Cost,
  type Trip,
} from "@/plan";

const ME = { id: "a-me", isAdmin: false };
const FRIEND = { id: "b-friend", isAdmin: false };
const THIRD = { id: "c-third", isAdmin: false };
const ADMIN = { id: "z-admin", isAdmin: true };
const stay = { arrivesOn: "2026-09-02", departsOn: "2027-01-20" };
const DELETED = "2026-10-05T10:00:00Z";

function monthly(id: string, amount: number, extra: Partial<Cost> = {}): Cost {
  return {
    id,
    createdBy: ME.id,
    name: id,
    amount,
    categoryId: "cat",
    sharing: "personal",
    recurrence: { kind: "monthly", startMonth: null, endMonth: null },
    ...extra,
  };
}

const sevilla: Trip = {
  id: "sevilla",
  createdBy: ME.id,
  name: "Sevilla",
  startsOn: "2026-11-13",
  endsOn: "2026-11-15",
  participantIds: [ME.id, FRIEND.id],
  deletedAt: DELETED,
  deletedBy: ME.id,
};
const onTrip = (id: string, amount: number, extra: Partial<Cost> = {}): Cost => ({
  ...monthly(id, amount),
  tripId: sevilla.id,
  sharing: "per-person",
  recurrence: { kind: "one-off", month: "" },
  ...extra,
});

const rent = monthly("rent", 35000);
const gym = monthly("gym", 3000, { deletedAt: DELETED, deletedBy: ME.id });
const sharedFlat = monthly("flat", 10000, {
  sharing: "shared",
  split: { mode: "equal", shares: [ME.id, FRIEND.id].map((studentId) => ({ studentId, value: null })) },
  deletedAt: DELETED,
  deletedBy: ME.id,
});
const hostel = onTrip("hostel", 9000, { deletedAt: DELETED, deletedBy: ME.id, deletedWith: "trip" });
const food = onTrip("food", 3000, { deletedAt: DELETED, deletedBy: ME.id, deletedWith: "trip" });
const plan = { ...stay, trips: [sevilla], costs: [rent, gym, sharedFlat, hostel, food] };

describe("things in the Bin", () => {
  it("no longer count in any totals", () => {
    expect(overview(plan, ME.id).total).toBe(5 * 35000);
    expect(overview(plan, FRIEND.id).total).toBe(0);
    expect(monthView(plan, ME.id, "2026-11").trips).toEqual([]);
    expect(monthView(plan, ME.id, "2026-11").total).toBe(35000);
  });

  it("are not shown as a Trip any more", () => {
    expect(() => tripView(plan, ME.id, sevilla.id)).toThrow();
  });

  it("are listed for whoever deleted them, with a Trip's Costs under the Trip", () => {
    const bin = binContents(plan, ME);
    expect(bin.trips.map((t) => [t.trip.id, t.costs.map((c) => c.id)])).toEqual([["sevilla", ["hostel", "food"]]]);
    expect(bin.costs.map((c) => c.id)).toEqual(["gym", "flat"]);
  });

  it("show shared Costs and Trips to every Participant, but not someone's Personal Costs", () => {
    const bin = binContents(plan, FRIEND);
    expect(bin.trips.map((t) => t.trip.id)).toEqual(["sevilla"]);
    expect(bin.costs.map((c) => c.id)).toEqual(["flat"]);
    expect(binContents(plan, THIRD)).toEqual({ trips: [], categories: [], costs: [] });
  });

  it("show everything to the Admin", () => {
    const bin = binContents(plan, ADMIN);
    expect(bin.trips.map((t) => t.trip.id)).toEqual(["sevilla"]);
    expect(bin.costs.map((c) => c.id)).toEqual(["gym", "flat"]);
  });
});

describe("restoring from the Bin", () => {
  it("lets a Participant restore a shared Cost", () => {
    expect(restoreCheck(plan, FRIEND, { cost: sharedFlat })).toEqual({ ok: true });
  });

  it("brings back a Trip with the Costs deleted with it", () => {
    expect(restoreCheck(plan, FRIEND, { trip: sevilla })).toEqual({ ok: true, costIds: ["hostel", "food"] });
  });

  it("won't restore one Cost of a Trip that is in the Bin, and offers the whole Trip instead", () => {
    expect(restoreCheck(plan, ME, { cost: hostel })).toEqual({ ok: false, reason: "trip-in-bin", tripId: "sevilla" });
  });

  it("is not possible for someone who can't see the thing", () => {
    expect(restoreCheck(plan, FRIEND, { cost: gym })).toEqual({ ok: false, reason: "not-allowed" });
  });
});

describe("deleting", () => {
  it("is only for the creator of a Cost or Trip", () => {
    expect(canBinCost(rent, ME.id)).toBe(true);
    expect(canBinCost(sharedFlat, FRIEND.id)).toBe(false);
    expect(canBinTrip(sevilla, ME.id)).toBe(true);
    expect(canBinTrip(sevilla, FRIEND.id)).toBe(false);
  });

  it("permanently from the Bin is also only for the creator", () => {
    expect(canPurge({ cost: sharedFlat }, ME.id)).toBe(true);
    expect(canPurge({ cost: sharedFlat }, FRIEND.id)).toBe(false);
    expect(canPurge({ trip: sevilla }, FRIEND.id)).toBe(false);
  });
});
