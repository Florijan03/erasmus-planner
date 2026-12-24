import { describe, expect, it } from "vitest";
import {
  canDeleteCost,
  canDeleteTrip,
  canEditCost,
  canEditTrip,
  overview,
  tripView,
  type Cost,
  type Trip,
} from "@/plan";

const ME = "a-me";
const FRIEND = "b-friend";
const THIRD = "c-third";
const stay = { arrivesOn: "2026-09-02", departsOn: "2027-01-20" };

// A Trip to Sevilla for the two of us, planned by me.
const sevilla: Trip = {
  id: "sevilla",
  createdBy: ME,
  name: "Sevilla",
  startsOn: "2026-11-13",
  endsOn: "2026-11-15",
  participantIds: [ME, FRIEND],
};

let nextId = 0;
function cost(extra: Partial<Cost> & Pick<Cost, "amount" | "sharing">): Cost {
  return {
    id: `s${++nextId}`,
    createdBy: ME,
    name: `Trošak ${nextId}`,
    categoryId: "hrana",
    tripId: sevilla.id,
    recurrence: { kind: "one-off", month: "" },
    ...extra,
  };
}

const apartment = cost({
  amount: 24000,
  categoryId: "smjestaj",
  sharing: "shared",
  split: { mode: "equal", shares: [ME, FRIEND].map((studentId) => ({ studentId, value: null })) },
});
const food = cost({ amount: 3000, sharing: "per-person" });
const myMuseum = cost({ amount: 1500, categoryId: "ulaznice", sharing: "personal" });
const friendsFlamenco = cost({ amount: 2500, categoryId: "ulaznice", sharing: "personal", createdBy: FRIEND });
const friendsSecret = cost({ amount: 5000, sharing: "personal", createdBy: FRIEND, isPrivate: true });
const plan = {
  ...stay,
  trips: [sevilla],
  costs: [apartment, food, myMuseum, friendsFlamenco, friendsSecret],
};

const tripCostIds = (viewerId: string) =>
  tripView(plan, viewerId, sevilla.id).categories.flatMap((c) => c.costs.map((l) => l.cost.id));

describe("Costs on a shared Trip", () => {
  it("adds a Per-person Cost in full to each Participant: €30 food on a Trip of two adds €30 to each", () => {
    const mine = overview({ ...stay, trips: [sevilla], costs: [food] }, ME);
    const friends = overview({ ...stay, trips: [sevilla], costs: [food] }, FRIEND);
    expect(mine.total).toBe(3000);
    expect(friends.total).toBe(3000);
  });

  it("shows a Participant's Personal Cost to everyone on the Trip, without counting it for the others", () => {
    expect(tripCostIds(ME)).toContain(friendsFlamenco.id);
    const line = tripView(plan, ME, sevilla.id)
      .categories.flatMap((c) => c.costs)
      .find((l) => l.cost.id === friendsFlamenco.id);
    expect(line?.myAmount).toBe(0);
  });

  it("hides another Participant's Private Cost from me and leaves it out of my numbers", () => {
    expect(tripCostIds(ME)).not.toContain(friendsSecret.id);
    expect(tripCostIds(FRIEND)).toContain(friendsSecret.id);
  });

  it("shows each Participant only their own part, and the whole Trip's total", () => {
    const mine = tripView(plan, ME, sevilla.id);
    const friends = tripView(plan, FRIEND, sevilla.id);
    // Me: half the apartment, my food, my museum.
    expect(mine.myTotal).toBe(12000 + 3000 + 1500);
    // My friend: half the apartment, their food, their flamenco and their private Cost.
    expect(friends.myTotal).toBe(12000 + 3000 + 2500 + 5000);
    // What I see of the Trip as a whole: apartment, food for two, both visible tickets.
    expect(mine.total).toBe(24000 + 2 * 3000 + 1500 + 2500);
    expect(overview(plan, ME).total).toBe(mine.myTotal);
  });

  it("isn't visible to a Student who isn't on the Trip", () => {
    expect(overview(plan, THIRD).costs).toEqual([]);
  });
});

describe("who may change a shared Trip and its Costs", () => {
  it("lets any Participant edit the Trip, and only its creator delete it", () => {
    expect(canEditTrip(sevilla, ME)).toBe(true);
    expect(canEditTrip(sevilla, FRIEND)).toBe(true);
    expect(canEditTrip(sevilla, THIRD)).toBe(false);
    expect(canDeleteTrip(sevilla, ME)).toBe(true);
    expect(canDeleteTrip(sevilla, FRIEND)).toBe(false);
  });

  it("lets any Participant edit Shared and Per-person Costs, and only the creator delete them", () => {
    expect(canEditCost(apartment, FRIEND, [sevilla])).toBe(true);
    expect(canEditCost(food, FRIEND, [sevilla])).toBe(true);
    expect(canDeleteCost(food, FRIEND)).toBe(false);
    expect(canDeleteCost(food, ME)).toBe(true);
  });

  it("keeps a Personal Cost editable by its owner only", () => {
    expect(canEditCost(myMuseum, FRIEND, [sevilla])).toBe(false);
    expect(canEditCost(friendsFlamenco, FRIEND, [sevilla])).toBe(true);
  });
});
