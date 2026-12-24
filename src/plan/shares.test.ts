import { describe, expect, it } from "vitest";
import {
  canDeleteCost,
  canEditCost,
  canPlaceInCategory,
  checkSplit,
  fillRemainingShares,
  monthView,
  overview,
  redistributeAmounts,
  shareAmounts,
  type Category,
  type Cost,
  type Split,
} from "@/plan";

const ME = "a-me";
const FRIEND = "b-friend";
const THIRD = "c-third";
const stay = { arrivesOn: "2026-09-02", departsOn: "2027-01-20" };

const equal = (...ids: string[]): Split => ({ mode: "equal", shares: ids.map((studentId) => ({ studentId, value: null })) });
const byPercent = (shares: Record<string, number>): Split => ({
  mode: "percent",
  shares: Object.entries(shares).map(([studentId, value]) => ({ studentId, value })),
});
const byAmount = (shares: Record<string, number>): Split => ({
  mode: "amount",
  shares: Object.entries(shares).map(([studentId, value]) => ({ studentId, value })),
});
const amounts = (amount: number, split: Split) =>
  Object.fromEntries(shareAmounts(amount, split).map((s) => [s.studentId, s.amount]));

function sharedRent(amount: number, split: Split, createdBy = ME): Cost {
  return {
    id: "rent",
    createdBy,
    name: "Najam stana",
    amount,
    categoryId: "stanovanje",
    sharing: "shared",
    split,
    recurrence: { kind: "monthly", startMonth: null, endMonth: null },
  };
}

describe("Shares of a Shared Cost", () => {
  it("splits equally by default: €90 between two Students gives €45 each", () => {
    expect(amounts(9000, equal(ME, FRIEND))).toEqual({ [ME]: 4500, [FRIEND]: 4500 });
  });

  it("splits by percentage: €700 at 60/40 gives €420 and €280", () => {
    // Percentages are kept in hundredths of a percent: 6000 is 60 %.
    expect(amounts(70000, byPercent({ [ME]: 6000, [FRIEND]: 4000 }))).toEqual({ [ME]: 42000, [FRIEND]: 28000 });
  });

  it("splits by amount exactly as entered", () => {
    expect(amounts(70000, byAmount({ [ME]: 42000, [FRIEND]: 28000 }))).toEqual({ [ME]: 42000, [FRIEND]: 28000 });
  });

  it("assigns a leftover cent consistently so Shares add up to the total: €100 three ways", () => {
    const split = amounts(10000, equal(THIRD, ME, FRIEND));
    expect(split).toEqual({ [ME]: 3334, [FRIEND]: 3333, [THIRD]: 3333 });
    expect(amounts(10000, equal(FRIEND, THIRD, ME))).toEqual(split);
  });

  it("assigns leftover cents of a percentage split too", () => {
    const split = amounts(1000, byPercent({ [ME]: 3333, [FRIEND]: 3333, [THIRD]: 3334 }));
    expect(Object.values(split).reduce((a, b) => a + b, 0)).toBe(1000);
  });
});

describe("checking a split before it is saved", () => {
  it("needs at least two Participants", () => {
    expect(checkSplit(9000, equal(ME))).toBe("too-few");
  });

  it("needs percentages that add up to 100", () => {
    expect(checkSplit(70000, byPercent({ [ME]: 6000, [FRIEND]: 3000 }))).toBe("percent-sum");
    expect(checkSplit(70000, byPercent({ [ME]: 6000, [FRIEND]: 4000 }))).toBeNull();
  });

  it("needs amounts that add up to the total", () => {
    expect(checkSplit(70000, byAmount({ [ME]: 42000, [FRIEND]: 20000 }))).toBe("amount-sum");
    expect(checkSplit(70000, byAmount({ [ME]: 42000, [FRIEND]: 28000 }))).toBeNull();
  });

  it("accepts an equal split of two or more", () => {
    expect(checkSplit(9000, equal(ME, FRIEND))).toBeNull();
  });
});

describe("changing the total of a Cost split by amount", () => {
  it("redistributes the Shares in the same proportion: €420/€280 becomes €450/€300 at €750", () => {
    const split = byAmount({ [ME]: 42000, [FRIEND]: 28000 });
    expect(amounts(75000, redistributeAmounts(split, 75000))).toEqual({ [ME]: 45000, [FRIEND]: 30000 });
  });

  it("still adds up exactly when the proportion doesn't divide evenly", () => {
    const split = redistributeAmounts(byAmount({ [ME]: 100, [FRIEND]: 200 }), 1000);
    expect(checkSplit(1000, split)).toBeNull();
  });

  it("splits equally when the old Shares were all zero", () => {
    expect(amounts(1000, redistributeAmounts(byAmount({ [ME]: 0, [FRIEND]: 0 }), 1000))).toEqual({
      [ME]: 500,
      [FRIEND]: 500,
    });
  });
});

describe("a Shared Cost in each Participant's numbers", () => {
  const rent = sharedRent(70000, byPercent({ [ME]: 6000, [FRIEND]: 4000 }));

  it("counts only my Share in my overview and Month view", () => {
    expect(overview({ ...stay, costs: [rent] }, ME).months[0].total).toBe(42000);
    expect(overview({ ...stay, costs: [rent] }, FRIEND).months[0].total).toBe(28000);
    expect(monthView({ ...stay, costs: [rent] }, FRIEND, "2026-10").total).toBe(28000);
  });

  it("is not in the numbers of a Student who isn't a Participant", () => {
    expect(overview({ ...stay, costs: [rent] }, THIRD).costs).toEqual([]);
  });

  it("lets any Participant edit it but only its creator delete it", () => {
    expect(canEditCost(rent, ME)).toBe(true);
    expect(canEditCost(rent, FRIEND)).toBe(true);
    expect(canEditCost(rent, THIRD)).toBe(false);
    expect(canDeleteCost(rent, ME)).toBe(true);
    expect(canDeleteCost(rent, FRIEND)).toBe(false);
  });
});

describe("the Category of a Shared Cost", () => {
  const builtIn: Category = { id: "b", name: "Stanovanje", kind: "built-in", ownerId: null, participantIds: [], isProtected: false };
  const myGym: Category = { id: "p", name: "Teretana", kind: "personal", ownerId: ME, participantIds: [], isProtected: false };
  const flat: Category = { id: "s", name: "Stan", kind: "shared", ownerId: ME, participantIds: [FRIEND], isProtected: false };

  it("must be one that all its Participants can see", () => {
    expect(canPlaceInCategory(builtIn, [ME, FRIEND])).toBe(true);
    expect(canPlaceInCategory(flat, [ME, FRIEND])).toBe(true);
    expect(canPlaceInCategory(myGym, [ME, FRIEND])).toBe(false);
    expect(canPlaceInCategory(flat, [ME, FRIEND, THIRD])).toBe(false);
  });

  it("can be any of my own Categories for a Personal Cost", () => {
    expect(canPlaceInCategory(myGym, [ME])).toBe(true);
  });
});

describe("filling in the rest of a split", () => {
  it("gives the other Participant the rest: 45 % leaves 55 %", () => {
    expect(fillRemainingShares(10000, [{ studentId: ME, value: 4500 }], [FRIEND])).toEqual([
      { studentId: FRIEND, value: 5500 },
    ]);
  });

  it("gives the rest of the total by amount: €700 with €300 typed leaves €400", () => {
    expect(fillRemainingShares(70000, [{ studentId: ME, value: 30000 }], [FRIEND])).toEqual([
      { studentId: FRIEND, value: 40000 },
    ]);
  });

  it("splits the rest equally between those not typed yet, with leftover cents assigned", () => {
    expect(fillRemainingShares(10000, [{ studentId: ME, value: 5000 }], [THIRD, FRIEND])).toEqual([
      { studentId: FRIEND, value: 2500 },
      { studentId: THIRD, value: 2500 },
    ]);
    const filled = fillRemainingShares(10000, [{ studentId: ME, value: 0 }], [FRIEND, THIRD]);
    expect(filled.reduce((s, f) => s + f.value, 0)).toBe(10000);
  });

  it("leaves nothing for the others when the typed Shares already exceed the whole", () => {
    expect(fillRemainingShares(10000, [{ studentId: ME, value: 12000 }], [FRIEND])).toEqual([
      { studentId: FRIEND, value: 0 },
    ]);
  });
});
