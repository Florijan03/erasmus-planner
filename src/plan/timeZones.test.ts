import { describe, expect, it } from "vitest";
import { timeZoneFor, todayIn } from "@/plan";

describe("a stay's time zone", () => {
  it("comes from its country", () => {
    expect(timeZoneFor("pt")).toBe("Europe/Lisbon");
    expect(timeZoneFor("ES")).toBe("Europe/Madrid");
    expect(timeZoneFor("fi")).toBe("Europe/Helsinki");
  });

  it("is Central European Time for a country not listed, or none", () => {
    expect(timeZoneFor("xx")).toBe("Europe/Berlin");
    expect(timeZoneFor(null)).toBe("Europe/Berlin");
  });

  it("gives today where the stay is: half past midnight in Madrid is still yesterday in Aveiro", () => {
    const now = new Date("2026-10-09T22:30:00Z");
    expect(todayIn("Europe/Madrid", now)).toBe("2026-10-10");
    expect(todayIn("Europe/Lisbon", now)).toBe("2026-10-09");
    expect(todayIn("Not/AZone", now)).toBe("2026-10-10");
  });
});
