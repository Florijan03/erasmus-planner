import { describe, expect, it } from "vitest";
import { addMonths, calendarMonth, pickRange } from "@/plan";

const madrid = { id: "madrid", startsOn: "2026-10-30", endsOn: "2026-11-02" }; // Fri – Mon
const sevilla = { id: "sevilla", startsOn: "2026-11-13", endsOn: "2026-11-15" }; // Fri – Sun
const granada = { id: "granada", startsOn: "2026-11-14", endsOn: "2026-11-16" }; // Sat – Mon

describe("a month of the calendar", () => {
  const november = calendarMonth("2026-11", []);

  it("runs in whole weeks from Monday to Sunday", () => {
    expect(november).toHaveLength(6);
    expect(november[0].days.map((d) => d.date)).toEqual([
      "2026-10-26", "2026-10-27", "2026-10-28", "2026-10-29", "2026-10-30", "2026-10-31", "2026-11-01",
    ]);
    expect(november[5].days[0].date).toBe("2026-11-30");
  });

  it("marks which days belong to the month", () => {
    expect(november[0].days.map((d) => d.inMonth)).toEqual([false, false, false, false, false, false, true]);
  });
});

describe("Trips in the calendar", () => {
  it("draws a Trip as a bar across its days", () => {
    const [bar] = calendarMonth("2026-11", [sevilla])[2].bars;
    expect(bar).toEqual({ tripId: "sevilla", startCol: 4, endCol: 6, lane: 0, startsHere: true, endsHere: true });
  });

  it("splits a Trip that crosses into the next week, and shows it in both months", () => {
    const weeks = calendarMonth("2026-11", [madrid]);
    expect(weeks[0].bars).toEqual([{ tripId: "madrid", startCol: 4, endCol: 6, lane: 0, startsHere: true, endsHere: false }]);
    expect(weeks[1].bars).toEqual([{ tripId: "madrid", startCol: 0, endCol: 0, lane: 0, startsHere: false, endsHere: true }]);
    expect(calendarMonth("2026-10", [madrid]).flatMap((w) => w.bars).length).toBeGreaterThan(0);
  });

  it("stacks Trips that overlap on separate lanes", () => {
    const week = calendarMonth("2026-11", [sevilla, granada])[2];
    expect(week.bars.map((b) => [b.tripId, b.lane])).toEqual([
      ["sevilla", 0],
      ["granada", 1],
    ]);
  });
});

describe("moving between months", () => {
  it("goes forward and back across years", () => {
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2027-01", -1)).toBe("2026-12");
  });
});

describe("picking dates like on a booking site", () => {
  it("takes the first tap as the start and the second as the end", () => {
    const start = pickRange(null, "2026-11-13");
    expect(start).toEqual({ start: "2026-11-13", end: null });
    expect(pickRange(start, "2026-11-15")).toEqual({ start: "2026-11-13", end: "2026-11-15" });
  });

  it("starts over when the second tap is before the start", () => {
    expect(pickRange({ start: "2026-11-13", end: null }, "2026-11-10")).toEqual({ start: "2026-11-10", end: null });
  });

  it("allows a one-day trip by tapping the same day twice", () => {
    expect(pickRange({ start: "2026-11-13", end: null }, "2026-11-13")).toEqual({ start: "2026-11-13", end: "2026-11-13" });
  });

  it("starts a new range after a full one", () => {
    expect(pickRange({ start: "2026-11-13", end: "2026-11-15" }, "2026-12-01")).toEqual({ start: "2026-12-01", end: null });
  });
});
