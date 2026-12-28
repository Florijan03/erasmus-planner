import { describe, expect, it } from "vitest";
import { monthView, overview, type Cost } from "@/plan";

const ME = "me";
const stay = { arrivesOn: "2026-09-02", departsOn: "2027-01-20" };

let nextId = 0;
function cost(amount: number, categoryId: string, recurrence: Cost["recurrence"], createdBy = ME): Cost {
  return { id: `c${++nextId}`, createdBy, name: `Trošak ${nextId}`, amount, categoryId, sharing: "personal", recurrence };
}
const everyMonth = { kind: "monthly", startMonth: null, endMonth: null } as const;

const rent = cost(35000, "stanovanje", everyMonth);
const groceries = cost(20000, "namirnice", everyMonth);
const snacks = cost(3000, "namirnice", everyMonth);
const deposit = cost(70000, "stanovanje", { kind: "one-off", month: "2026-09" });
const gym = cost(3000, "ostalo", { kind: "monthly", startMonth: "2026-10", endMonth: "2026-12" });
const friendsRent = cost(40000, "stanovanje", everyMonth, "friend");
const costs = [rent, groceries, snacks, deposit, gym, friendsRent];

describe("the Month view", () => {
  it("groups my Costs in a month by Category, biggest Category first", () => {
    const view = monthView({ ...stay, costs }, ME, "2026-09");
    expect(view.categories.map((c) => [c.categoryId, c.total])).toEqual([
      ["stanovanje", 105000],
      ["namirnice", 23000],
    ]);
    expect(view.categories[0].costs.map((line) => line.cost.id)).toEqual([deposit.id, rent.id]);
    expect(view.total).toBe(128000);
  });

  it("shows a One-off Cost only in its month and a Monthly Cost in every month it covers", () => {
    const october = monthView({ ...stay, costs }, ME, "2026-10");
    expect(october.categories.flatMap((c) => c.costs.map((line) => line.cost.id))).toEqual(
      expect.arrayContaining([rent.id, groceries.id, snacks.id, gym.id]),
    );
    expect(october.categories.flatMap((c) => c.costs.map((line) => line.cost.id))).not.toContain(deposit.id);
    expect(monthView({ ...stay, costs }, ME, "2027-01").categories.map((c) => c.categoryId)).not.toContain("ostalo");
  });

  it("leaves out other Students' Personal Costs", () => {
    const view = monthView({ ...stay, costs }, ME, "2026-11");
    expect(view.categories.flatMap((c) => c.costs.map((line) => line.cost.id))).not.toContain(friendsRent.id);
  });

  it("adds up to the same month total as the overview, in every month", () => {
    const plan = { ...stay, costs };
    for (const { month, total } of overview(plan, ME).months) {
      const view = monthView(plan, ME, month);
      expect(view.total).toBe(total);
      expect(view.categories.reduce((sum, c) => sum + c.total, 0)).toBe(total);
    }
  });

  it("is empty for a month without Costs", () => {
    expect(monthView({ ...stay, costs: [] }, ME, "2026-09")).toEqual({ month: "2026-09", total: 0, paid: 0, categories: [], trips: [] });
  });
});
