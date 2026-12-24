import { describe, expect, it } from "vitest";
import {
  binCategory,
  binContents,
  overview,
  restoreCheck,
  restoredCategoryId,
  type Category,
  type Cost,
} from "@/plan";

const ME = { id: "a-me", isAdmin: false };
const FRIEND = { id: "b-friend", isAdmin: false };
const stay = { arrivesOn: "2026-09-02", departsOn: "2027-01-20" };

const ostalo: Category = { id: "ostalo", name: "Ostalo", kind: "built-in", ownerId: null, participantIds: [], isProtected: true };
const myGym: Category = { id: "my-gym", name: "Teretana", kind: "personal", ownerId: ME.id, participantIds: [], isProtected: false };
const friendsGym: Category = { id: "friends-gym", name: "Teretana", kind: "personal", ownerId: FRIEND.id, participantIds: [], isProtected: false };
const flat: Category = { id: "flat", name: "Stan", kind: "shared", ownerId: ME.id, participantIds: [FRIEND.id], isProtected: false };

function monthly(id: string, categoryId: string, createdBy: string, amount = 1000): Cost {
  return {
    id,
    createdBy,
    name: id,
    amount,
    categoryId,
    sharing: "personal",
    recurrence: { kind: "monthly", startMonth: null, endMonth: null },
  };
}

const membership = monthly("membership", "my-gym", ME.id);
const friendsMembership = monthly("friends-membership", "friends-gym", FRIEND.id);
const myLamp = monthly("lamp", "flat", ME.id);
const friendsSofa = monthly("sofa", "flat", FRIEND.id);
const plan = {
  ...stay,
  categories: [ostalo, myGym, friendsGym, flat],
  costs: [membership, friendsMembership, myLamp, friendsSofa],
};

function bin(categoryId: string, actor = ME.id) {
  const result = binCategory(plan, categoryId, actor, "2026-10-05T10:00:00Z");
  if (!result.ok) throw new Error(result.reason);
  return result;
}

describe("deleting a Category", () => {
  it("is only for its creator, never for Ostalo", () => {
    expect(binCategory(plan, "flat", FRIEND.id)).toEqual({ ok: false, reason: "not-allowed" });
    expect(binCategory(plan, "ostalo", ME.id)).toEqual({ ok: false, reason: "not-allowed" });
  });

  it("moves it and all its Costs to the Bin, recorded as deleted together", () => {
    const result = bin("my-gym");
    expect(result.binnedCostIds).toEqual(["membership"]);
    expect(result.plan.costs.find((c) => c.id === "membership")).toMatchObject({ deletedWith: "category" });
    expect(binContents(result.plan, ME).categories.map((c) => [c.category.id, c.costs.map((x) => x.id)])).toEqual([
      ["my-gym", ["membership"]],
    ]);
    expect(overview(result.plan, ME.id).total).toBe(5 * 1000);
  });

  it("never touches another Student's Category with the same name", () => {
    const result = bin("my-gym");
    expect(overview(result.plan, FRIEND.id).costs.map((l) => l.cost.id)).toContain("friends-membership");
    expect(result.plan.categories?.find((c) => c.id === "friends-gym")?.deletedAt).toBeFalsy();
  });

  it("of a Shared Category, bins every Participant's Costs in it, and every Participant can restore it", () => {
    const result = bin("flat");
    expect(result.binnedCostIds).toEqual(["lamp", "sofa"]);
    expect(overview(result.plan, FRIEND.id).costs.map((l) => l.cost.id)).not.toContain("sofa");
    expect(binContents(result.plan, FRIEND).categories.map((c) => c.category.id)).toEqual(["flat"]);
    expect(restoreCheck(result.plan, FRIEND, { category: result.plan.categories!.find((c) => c.id === "flat")! })).toEqual({
      ok: true,
      costIds: ["lamp", "sofa"],
    });
  });

  it("won't bring back one of its Costs alone while the Category is in the Bin", () => {
    const result = bin("my-gym");
    const cost = result.plan.costs.find((c) => c.id === "membership")!;
    expect(restoreCheck(result.plan, ME, { cost })).toEqual({ ok: false, reason: "category-in-bin", categoryId: "my-gym" });
  });
});

describe("restoring a Cost whose Category was deleted for good", () => {
  it("puts it in Ostalo", () => {
    const categories = [ostalo, flat];
    expect(restoredCategoryId(membership, categories)).toBe("ostalo");
    expect(restoredCategoryId(myLamp, categories)).toBe("flat");
  });
});
