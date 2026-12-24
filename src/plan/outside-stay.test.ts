import { describe, expect, it } from "vitest";
import { overview, type Cost, type Trip } from "@/plan";

const ME = "me";
// The stay used to run until June; the Admin shortened it to May.
const untilJune = { arrivesOn: "2027-02-01", departsOn: "2027-06-30" };
const untilMay = { arrivesOn: "2027-02-01", departsOn: "2027-05-31" };

function monthly(id: string, startMonth: string | null, endMonth: string | null): Cost {
  return {
    id,
    createdBy: ME,
    name: id,
    amount: 1000,
    categoryId: "x",
    sharing: "personal",
    recurrence: { kind: "monthly", startMonth, endMonth },
  };
}

const runsUntilJune = monthly("phone", "2027-04", "2027-06");
const onlyJune = monthly("summer-course", "2027-06", "2027-06");
const juneFlight: Cost = { ...monthly("flight", null, null), recurrence: { kind: "one-off", month: "2027-06" } };
const costs = [runsUntilJune, onlyJune, juneFlight];

describe("Costs when the stay is shortened", () => {
  const shortened = overview({ ...untilMay, costs }, ME);

  it("counts a Monthly Cost that runs past the stay only in the months inside it", () => {
    const phone = shortened.costs.find((l) => l.cost.id === "phone");
    expect(phone?.months).toEqual(["2027-04", "2027-05"]);
    expect(shortened.outsideStay).not.toContain("phone");
  });

  it("flags a Monthly Cost with no month inside the stay, and leaves it out of the totals", () => {
    expect(shortened.outsideStay).toContain("summer-course");
  });

  it("flags a One-off Cost in a month outside the stay", () => {
    expect(shortened.outsideStay).toContain("flight");
  });

  it("keeps every Cost; nothing is deleted", () => {
    expect(shortened.costs.map((l) => l.cost.id).sort()).toEqual(["flight", "phone", "summer-course"]);
    expect(shortened.total).toBe(2 * 1000);
  });
});

describe("extending the stay again", () => {
  it("makes previously flagged Costs count again", () => {
    const extended = overview({ ...untilJune, costs }, ME);
    expect(extended.outsideStay).toEqual([]);
    expect(extended.total).toBe(3 * 1000 + 1000 + 1000);
  });
});

describe("a Trip that ends up outside the stay", () => {
  it("has its Costs flagged and left out of the totals", () => {
    const trip: Trip = {
      id: "porto",
      createdBy: ME,
      name: "Porto",
      startsOn: "2027-06-10",
      endsOn: "2027-06-12",
      participantIds: [ME],
    };
    const ticket: Cost = { ...juneFlight, id: "porto-bus", tripId: "porto" };
    const result = overview({ ...untilMay, trips: [trip], costs: [ticket] }, ME);
    expect(result.outsideStay).toEqual(["porto-bus"]);
    expect(result.total).toBe(0);
  });
});
