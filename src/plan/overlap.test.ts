import { describe, expect, it } from "vitest";
import { overlappingTrips, tripsOnDay } from "@/plan";

const sevilla = { id: "s", name: "Sevilla", startsOn: "2026-11-13", endsOn: "2026-11-15" };
const madrid = { id: "m", name: "Madrid", startsOn: "2026-10-30", endsOn: "2026-11-02" };

describe("other Trips on the calendar", () => {
  it("are found on each of their days, first and last included", () => {
    expect(tripsOnDay([sevilla, madrid], "2026-11-13").map((t) => t.id)).toEqual(["s"]);
    expect(tripsOnDay([sevilla, madrid], "2026-11-02").map((t) => t.id)).toEqual(["m"]);
    expect(tripsOnDay([sevilla, madrid], "2026-11-10")).toEqual([]);
  });
});

describe("dates that overlap another Trip", () => {
  it("are those that share a night with it", () => {
    expect(overlappingTrips({ start: "2026-11-14", end: "2026-11-17" }, [sevilla, madrid]).map((t) => t.id)).toEqual(["s"]);
    expect(overlappingTrips({ start: "2026-10-01", end: "2026-12-01" }, [sevilla, madrid]).map((t) => t.id)).toEqual(["s", "m"]);
  });

  it("do not include coming back the day the next Trip leaves", () => {
    expect(overlappingTrips({ start: "2026-11-10", end: "2026-11-13" }, [sevilla])).toEqual([]);
    expect(overlappingTrips({ start: "2026-11-15", end: "2026-11-18" }, [sevilla])).toEqual([]);
  });
});
