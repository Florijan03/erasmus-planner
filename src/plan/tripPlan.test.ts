import { describe, expect, it } from "vitest";
import { linkHost, nextPlanStatus, normaliseLink, planGroups, planKindCategory, type PlanItem } from "@/plan";

function item(id: string, kind: PlanItem["kind"], status: PlanItem["status"] = "want"): PlanItem {
  return { id, tripId: "t", createdBy: "a", kind, name: id, note: null, url: null, status };
}

describe("a Trip's plan", () => {
  it("is grouped by kind in a fixed order, leaving out empty kinds", () => {
    const groups = planGroups([item("fado", "try"), item("belem", "visit"), item("market", "eat")]);
    expect(groups.map((g) => g.kind)).toEqual(["visit", "eat", "try"]);
  });

  it("puts what is done at the bottom of its group and counts it", () => {
    const [visit] = planGroups([item("a", "visit", "done"), item("b", "visit"), item("c", "visit", "booked")]);
    expect(visit.items.map((i) => i.id)).toEqual(["b", "c", "a"]);
    expect(visit).toMatchObject({ done: 1, total: 3 });
  });
});

describe("ticking off a plan item", () => {
  it("marks it done, and untick it back to wanted", () => {
    expect(nextPlanStatus("want")).toBe("done");
    expect(nextPlanStatus("booked")).toBe("done");
    expect(nextPlanStatus("done")).toBe("want");
  });
});

describe("a plan item's link", () => {
  it("gets https:// when typed without it, and only web addresses are kept", () => {
    expect(normaliseLink("oceanario.pt/bilhetes")).toBe("https://oceanario.pt/bilhetes");
    expect(normaliseLink(" http://a.pt ")).toBe("http://a.pt");
    expect(normaliseLink("")).toBeNull();
    expect(normaliseLink("javascript:alert(1)")).toBeUndefined();
    expect(normaliseLink("not a link")).toBeUndefined();
  });

  it("is shown by its site's name", () => {
    expect(linkHost("https://www.visitlisboa.com/en/places")).toBe("visitlisboa.com");
    expect(linkHost("https://maps.app.goo.gl/x")).toBe("maps.app.goo.gl");
  });
});

describe("a plan item turned into a Cost", () => {
  it("starts in the Trip Category that fits its kind", () => {
    expect(planKindCategory("eat")).toBe("Hrana");
    expect(planKindCategory("visit")).toBe("Ulaznice i aktivnosti");
    expect(planKindCategory("try")).toBe("Ulaznice i aktivnosti");
    expect(planKindCategory("other")).toBeNull();
  });
});
