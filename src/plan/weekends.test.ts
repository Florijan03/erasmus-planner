import { describe, expect, it } from "vitest";
import { freeWeekends } from "@/plan";

const stay = { arrivesOn: "2026-09-02", departsOn: "2027-01-20" };
const sevilla = { startsOn: "2026-11-13", endsOn: "2026-11-15" }; // Fri – Sun
const madrid = { startsOn: "2026-10-30", endsOn: "2026-11-02" }; // Fri – Mon

describe("free weekends in a month", () => {
  it("counts every weekend of a month without Trips", () => {
    // December 2026 has Saturdays on the 5th, 12th, 19th and 26th.
    expect(freeWeekends("2026-12", stay, [])).toBe(4);
  });

  it("leaves out weekends a Trip takes", () => {
    // November: 7–8, 14–15 (Sevilla), 21–22, 28–29.
    expect(freeWeekends("2026-11", stay, [sevilla, madrid])).toBe(3);
  });

  it("counts a weekend in the month of its Saturday", () => {
    // October: 3, 10, 17, 24 and 31 (Madrid, 30 October – 2 November).
    expect(freeWeekends("2026-10", stay, [sevilla, madrid])).toBe(4);
  });

  it("only counts weekends within the stay", () => {
    // The stay ends on Wednesday 20 January 2027: Saturdays 2, 9 and 16 are in it.
    expect(freeWeekends("2027-01", stay, [])).toBe(3);
  });
});
