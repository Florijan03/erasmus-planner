import { describe, expect, it } from "vitest";
import { dayLabel, itemsOutside, planDay, tripDayCount, tripDays } from "./planDays";

describe("a Trip's days", () => {
  it("follow from its dates", () => {
    const sevilla = { startsOn: "2026-11-13", endsOn: "2026-11-15" };
    expect(tripDayCount(sevilla)).toBe(3);
    expect(tripDays(sevilla)).toEqual([
      { day: 1, date: "2026-11-13" },
      { day: 2, date: "2026-11-14" },
      { day: 3, date: "2026-11-15" },
    ]);
  });

  it("run over the end of a month", () => {
    expect(tripDays({ startsOn: "2026-10-31", endsOn: "2026-11-01" }).map((d) => d.date)).toEqual([
      "2026-10-31",
      "2026-11-01",
    ]);
  });

  it("without dates are as many as planned, one when nobody said", () => {
    expect(tripDays({ startsOn: null, endsOn: null, dayCount: 4 })).toHaveLength(4);
    expect(tripDays({ startsOn: null, endsOn: null, dayCount: 4 })[0]).toEqual({ day: 1, date: null });
    expect(tripDayCount({ startsOn: null, endsOn: null })).toBe(1);
  });

  it("are named by weekday and date, or by number", () => {
    expect(dayLabel({ day: 1, date: "2026-11-13" })).toBe("pet 13. 11.");
    expect(dayLabel({ day: 2, date: "2026-11-14" }, "en")).toBe("Sat 14 Nov");
    expect(dayLabel({ day: 3, date: null })).toBe("3. dan");
    expect(dayLabel({ day: 3, date: null }, "en")).toBe("Day 3");
  });
});

describe("an item's day", () => {
  it("is one of the Trip's days, else none", () => {
    expect(planDay("2", 3)).toBe(2);
    expect(planDay(3, 3)).toBe(3);
    expect(planDay("4", 3)).toBeNull();
    expect(planDay("0", 3)).toBeNull();
    expect(planDay("", 3)).toBeNull();
    expect(planDay("1.5", 3)).toBeNull();
  });

  it("is lost when its day is gone from a shorter Trip", () => {
    const items = [{ day: 1 }, { day: 4 }, { day: null }, { day: 3 }];
    expect(itemsOutside(items, 3)).toEqual([{ day: 4 }]);
    expect(itemsOutside(items, 2)).toEqual([{ day: 4 }, { day: 3 }]);
  });
});
