import { describe, expect, it } from "vitest";
import { categoryUsage, exportRows, filterCostLines, overview, tripCostsToCopy, type Cost, type Trip } from "@/plan";

const ME = "a-me";
const FRIEND = "b-friend";
const stay = { arrivesOn: "2026-09-02", departsOn: "2027-01-20" }; // 5 months

function cost(id: string, amount: number, extra: Partial<Cost> = {}): Cost {
  return {
    id,
    createdBy: ME,
    name: id,
    amount,
    categoryId: "stanovanje",
    sharing: "personal",
    recurrence: { kind: "monthly", startMonth: null, endMonth: null },
    ...extra,
  };
}

describe("the average per month", () => {
  it("is the stay's total spread over its months", () => {
    const plan = { ...stay, costs: [cost("rent", 35000), cost("deposit", 70000, { recurrence: { kind: "one-off", month: "2026-09" } })] };
    expect(overview(plan, ME).averagePerMonth).toBe((5 * 35000 + 70000) / 5);
  });

  it("is rounded to whole cents", () => {
    const plan = { ...stay, costs: [cost("x", 100, { recurrence: { kind: "one-off", month: "2026-09" } })] };
    expect(overview(plan, ME).averagePerMonth).toBe(20);
    const odd = { ...stay, costs: [cost("y", 101, { recurrence: { kind: "one-off", month: "2026-09" } })] };
    expect(Number.isInteger(overview(odd, ME).averagePerMonth)).toBe(true);
  });
});

describe("searching and filtering my Costs", () => {
  const lines = overview(
    {
      ...stay,
      costs: [
        cost("Najam stana", 35000, { sharing: "shared", split: { mode: "equal", shares: [ME, FRIEND].map((studentId) => ({ studentId, value: null })) } }),
        cost("Ćevapi petkom", 2000, { categoryId: "jelo-vani" }),
        cost("Teretana", 3000, { categoryId: "teretana" }),
      ],
    },
    ME,
  ).costs;
  const names = (filter: Parameters<typeof filterCostLines>[1]) => filterCostLines(lines, filter).map((l) => l.cost.name);

  it("finds Costs by name, ignoring case and Croatian letters", () => {
    expect(names({ query: "cevapi" })).toEqual(["Ćevapi petkom"]);
    expect(names({ query: "NAJAM" })).toEqual(["Najam stana"]);
  });

  it("filters by Category", () => {
    expect(names({ categoryId: "teretana" })).toEqual(["Teretana"]);
  });

  it("filters shared Costs from only mine", () => {
    expect(names({ sharing: "shared" })).toEqual(["Najam stana"]);
    expect(names({ sharing: "mine" })).toEqual(["Ćevapi petkom", "Teretana"]);
  });

  it("shows everything without a filter", () => {
    expect(names({})).toHaveLength(3);
  });
});

describe("copying a Trip", () => {
  const trip: Trip = { id: "sevilla", createdBy: FRIEND, name: "Sevilla", startsOn: "2026-11-13", endsOn: "2026-11-15", participantIds: [ME, FRIEND] };
  const onTrip = (id: string, extra: Partial<Cost>): Cost =>
    cost(id, 1000, { tripId: "sevilla", recurrence: { kind: "one-off", month: "" }, ...extra });
  const costs = [
    onTrip("apartment", { sharing: "shared", createdBy: FRIEND }),
    onTrip("food", { sharing: "per-person", createdBy: FRIEND }),
    onTrip("my-ticket", { sharing: "personal" }),
    onTrip("friends-ticket", { sharing: "personal", createdBy: FRIEND }),
    onTrip("old", { sharing: "shared", deletedAt: "2026-12-01T00:00:00Z" }),
  ];

  it("takes the shared and Per-person Costs and my own, but not other people's own or binned ones", () => {
    expect(tripCostsToCopy({ ...stay, trips: [trip], costs }, trip.id, ME).map((c) => c.id)).toEqual([
      "apartment",
      "food",
      "my-ticket",
    ]);
  });
});

describe("exporting the plan", () => {
  it("has a row for each Cost in each month, adding up to the overview total", () => {
    const sevilla: Trip = { id: "sevilla", createdBy: ME, name: "Sevilla", startsOn: "2026-11-13", endsOn: "2026-11-15", participantIds: [ME] };
    const plan = {
      ...stay,
      trips: [sevilla],
      costs: [
        cost("Najam", 35000),
        cost("Polog", 70000, { recurrence: { kind: "one-off", month: "2026-09" } }),
        cost("Hostel", 9000, { tripId: "sevilla", recurrence: { kind: "one-off", month: "" }, categoryId: "smjestaj" }),
      ],
    };
    const rows = exportRows(plan, ME);
    expect(rows.filter((r) => r.month === "2026-09").map((r) => r.name)).toEqual(["Polog", "Najam"]);
    expect(rows.find((r) => r.name === "Hostel")).toMatchObject({ month: "2026-11", tripName: "Sevilla", amount: 9000 });
    expect(rows.reduce((sum, r) => sum + r.amount, 0)).toBe(overview(plan, ME).total);
  });
});

describe("what each Category holds", () => {
  it("counts my Costs in it and adds up my part for the whole stay", () => {
    const plan = { ...stay, costs: [cost("rent", 35000), cost("deposit", 70000, { recurrence: { kind: "one-off", month: "2026-09" } }), cost("gym", 3000, { categoryId: "gym" })] };
    expect(categoryUsage(plan, ME)).toEqual({
      stanovanje: { count: 2, total: 5 * 35000 + 70000 },
      gym: { count: 1, total: 5 * 3000 },
    });
  });
});
