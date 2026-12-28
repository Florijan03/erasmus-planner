import { describe, expect, it } from "vitest";
import { overview, type Cost } from "@/plan";

const ME = "me";
const FRIEND = "friend";
// 2 Sep 2026 – 20 Jan 2027: Sep, Oct, Nov, Dec, Jan.
const stay = { arrivesOn: "2026-09-02", departsOn: "2027-01-20" };

let nextId = 0;
function monthly(amount: number, extra: Partial<Cost> = {}, range: { startMonth?: string; endMonth?: string } = {}): Cost {
  return {
    id: `c${++nextId}`,
    createdBy: ME,
    name: "Trošak",
    amount,
    categoryId: "cat",
    sharing: "personal",
    recurrence: { kind: "monthly", startMonth: range.startMonth ?? null, endMonth: range.endMonth ?? null },
    ...extra,
  };
}

function oneOff(amount: number, month: string, extra: Partial<Cost> = {}): Cost {
  return { ...monthly(amount, extra), recurrence: { kind: "one-off", month } };
}

function monthTotals(costs: Cost[], viewer = ME) {
  return Object.fromEntries(overview({ ...stay, costs }, viewer).months.map((m) => [m.month, m.total]));
}

describe("the Erasmus Stay overview", () => {
  it("applies a Monthly Cost to every month of the stay by default", () => {
    const result = overview({ ...stay, costs: [monthly(35000)] }, ME);
    expect(result.total).toBe(5 * 35000);
    expect(result.months.map((m) => m.total)).toEqual([35000, 35000, 35000, 35000, 35000]);
  });

  it("puts a gym Cost from October to December only in those months", () => {
    expect(monthTotals([monthly(3000, {}, { startMonth: "2026-10", endMonth: "2026-12" })])).toEqual({
      "2026-09": 0,
      "2026-10": 3000,
      "2026-11": 3000,
      "2026-12": 3000,
      "2027-01": 0,
    });
  });

  it("clips a Monthly Cost to the months of the stay", () => {
    const result = overview({ ...stay, costs: [monthly(1000, {}, { startMonth: "2026-06", endMonth: "2026-10" })] }, ME);
    expect(result.total).toBe(2 * 1000);
    expect(result.outsideStay).toEqual([]);
  });

  it("counts a One-off Cost once, in its month", () => {
    const result = overview({ ...stay, costs: [oneOff(70000, "2026-09")] }, ME);
    expect(result.total).toBe(70000);
    expect(monthTotals([oneOff(70000, "2026-09")])["2026-09"]).toBe(70000);
  });

  it("adds up my Costs per month and for the whole stay", () => {
    const result = overview({ ...stay, costs: [monthly(35000), oneOff(70000, "2026-09")] }, ME);
    expect(result.months[0]).toEqual({ month: "2026-09", total: 105000, paid: 0 });
    expect(result.total).toBe(5 * 35000 + 70000);
  });

  it("never counts another Student's Personal Cost in my numbers", () => {
    const result = overview({ ...stay, costs: [monthly(35000, { createdBy: FRIEND })] }, ME);
    expect(result.total).toBe(0);
    expect(result.costs).toEqual([]);
  });

  it("flags Costs that fall outside the stay and leaves them out of the totals", () => {
    const flight = oneOff(20000, "2027-03");
    const summer = monthly(1000, {}, { startMonth: "2027-06", endMonth: "2027-08" });
    const result = overview({ ...stay, costs: [flight, summer, monthly(500)] }, ME);
    expect(result.outsideStay).toEqual([flight.id, summer.id]);
    expect(result.total).toBe(5 * 500);
  });

  it("lists the Costs I see with my amount and the months they count in", () => {
    const gym = monthly(3000, {}, { startMonth: "2026-10", endMonth: "2026-11" });
    const [row] = overview({ ...stay, costs: [gym] }, ME).costs;
    expect(row).toMatchObject({ cost: gym, myAmount: 3000, months: ["2026-10", "2026-11"], total: 6000 });
  });
});
