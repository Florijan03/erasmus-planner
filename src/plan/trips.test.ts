import { describe, expect, it } from "vitest";
import { checkTripDates, monthView, overview, tripsForNewCost, tripView, type Cost, type Trip } from "@/plan";

const ME = "me";
const FRIEND = "friend";
const stay = { arrivesOn: "2026-09-02", departsOn: "2027-01-20" };

// Madrid starts at the end of October and ends in November.
const madrid: Trip = {
  id: "madrid",
  createdBy: ME,
  name: "Madrid",
  startsOn: "2026-10-30",
  endsOn: "2026-11-02",
  participantIds: [ME],
};
const friendsTrip: Trip = {
  id: "rome",
  createdBy: FRIEND,
  name: "Rim",
  startsOn: "2026-12-05",
  endsOn: "2026-12-08",
  participantIds: [FRIEND],
};

let nextId = 0;
function tripCost(trip: Trip, amount: number, categoryId: string, createdBy = trip.createdBy): Cost {
  return {
    id: `t${++nextId}`,
    createdBy,
    name: `Trošak ${nextId}`,
    amount,
    categoryId,
    tripId: trip.id,
    sharing: "personal",
    // A Trip's Costs are one-off; their month comes from the Trip.
    recurrence: { kind: "one-off", month: "2000-01" },
  };
}
const rent: Cost = {
  id: "rent",
  createdBy: ME,
  name: "Najam",
  amount: 35000,
  categoryId: "stanovanje",
  sharing: "personal",
  recurrence: { kind: "monthly", startMonth: null, endMonth: null },
};

const train = tripCost(madrid, 6000, "prijevoz");
const hostel = tripCost(madrid, 9000, "smjestaj");
const tapas = tripCost(madrid, 4000, "hrana");
const metro = tripCost(madrid, 1000, "prijevoz");
const romeFlight = tripCost(friendsTrip, 15000, "prijevoz");
const plan = { ...stay, trips: [madrid, friendsTrip], costs: [rent, train, hostel, tapas, metro, romeFlight] };

describe("the Trip view", () => {
  it("shows the Trip's Costs by Category, biggest first, with the Trip's total", () => {
    const view = tripView(plan, ME, "madrid");
    expect(view.categories.map((c) => [c.categoryId, c.total])).toEqual([
      ["smjestaj", 9000],
      ["prijevoz", 7000],
      ["hrana", 4000],
    ]);
    expect(view.total).toBe(20000);
    expect(view.myTotal).toBe(20000);
    expect(view.month).toBe("2026-10");
  });
});

describe("a Trip in my numbers", () => {
  it("counts all of a Trip's Costs in the month it starts, even when it ends the next month", () => {
    const months = Object.fromEntries(overview(plan, ME).months.map((m) => [m.month, m.total]));
    expect(months["2026-10"]).toBe(35000 + 20000);
    expect(months["2026-11"]).toBe(35000);
  });

  it("shows Trips as their own row in the Month view, apart from the Categories", () => {
    const october = monthView(plan, ME, "2026-10");
    expect(october.categories.map((c) => c.categoryId)).toEqual(["stanovanje"]);
    expect(october.trips).toEqual([{ trip: madrid, total: 20000, paid: 0 }]);
    expect(october.total).toBe(55000);
    expect(monthView(plan, ME, "2026-11").trips).toEqual([]);
  });

  it("includes Trips in the overview total", () => {
    expect(overview(plan, ME).total).toBe(5 * 35000 + 20000);
  });

  it("never counts another Student's personal Trip", () => {
    expect(monthView(plan, ME, "2026-12").trips).toEqual([]);
    expect(monthView(plan, FRIEND, "2026-12").trips).toEqual([{ trip: friendsTrip, total: 15000, paid: 0 }]);
  });
});

describe("the dates of a Trip", () => {
  it("must lie within the Erasmus Stay", () => {
    expect(checkTripDates(stay, "2026-10-30", "2026-11-02")).toBeNull();
    expect(checkTripDates(stay, "2026-08-30", "2026-09-05")).toBe("outside-stay");
    expect(checkTripDates(stay, "2027-01-18", "2027-01-25")).toBe("outside-stay");
  });

  it("must not end before it starts", () => {
    expect(checkTripDates(stay, "2026-11-02", "2026-10-30")).toBe("order");
  });
});

describe("a Trip without dates", () => {
  const lisbon: Trip = { id: "lisbon", createdBy: ME, name: "Lisabon", startsOn: null, endsOn: null, participantIds: [ME] };
  const ticket = tripCost(lisbon, 8000, "prijevoz");
  const undatedPlan = { ...stay, trips: [madrid, lisbon], costs: [rent, train, ticket] };

  it("counts its Costs in no month and not in the stay's total", () => {
    const result = overview(undatedPlan, ME);
    expect(result.total).toBe(rent.amount * 5 + 6000);
    expect(result.months.every((m) => monthView(undatedPlan, ME, m.month).trips.every((t) => t.trip.id !== "lisbon"))).toBe(true);
  });

  it("isn't outside the stay, it just waits for dates", () => {
    expect(overview(undatedPlan, ME).outsideStay).toEqual([]);
  });

  it("still shows its Costs and totals on its own screen", () => {
    const view = tripView(undatedPlan, ME, "lisbon");
    expect(view.month).toBeNull();
    expect(view.myTotal).toBe(8000);
  });
});

describe("the Trips offered for a new Cost under +", () => {
  const trip = (id: string, startsOn: string | null, endsOn: string | null) => ({ id, startsOn, endsOn });
  const past = trip("past", "2026-10-09", "2026-10-11");
  const recent = trip("recent", "2026-12-04", "2026-12-07");
  const now = trip("now", "2026-12-28", "2027-01-02");
  const soon = trip("soon", "2027-01-10", "2027-01-12");
  const later = trip("later", "2027-01-15", "2027-01-17");
  const undated = trip("undated", null, null);

  it("puts the Trip under way first, then the coming ones, then the latest past ones, then those without dates", () => {
    const order = tripsForNewCost([undated, past, later, recent, soon, now], "2026-12-30").map((t) => t.id);
    expect(order).toEqual(["now", "soon", "later", "recent", "past", "undated"]);
  });

  it("counts a Trip as under way on its first and last day", () => {
    expect(tripsForNewCost([soon, now], "2027-01-02")[0].id).toBe("now");
    expect(tripsForNewCost([recent, soon], "2027-01-10")[0].id).toBe("soon");
  });
});
