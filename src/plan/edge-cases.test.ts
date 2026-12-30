import { describe, expect, it } from "vitest";
import { MAX_AMOUNT, parseAmount } from "./amount";
import { formatMoney } from "./money";
import { stayMonths } from "./months";
import { tripDays } from "./planDays";
import { checkSplit, shareAmounts } from "./shares";
import { checkTripDates, tripNights } from "./trips";

// The rough edges of what Students type and plan (see PROVJERA.md).
describe("an amount as typed", () => {
  it("takes a comma or a dot for cents, and dots for thousands", () => {
    expect(parseAmount("12,5")).toBe(1250);
    expect(parseAmount("12.50")).toBe(1250);
    expect(parseAmount("1.234,56")).toBe(123456);
    expect(parseAmount(" 350 € ")).toBe(35000);
    expect(parseAmount("0")).toBe(0);
    expect(parseAmount("0,00")).toBe(0);
  });

  it("refuses what is no amount", () => {
    for (const text of ["", "-5", "-5,00", "abc", "12,345", "1,2,3", "12.345.6", "1e5", "€"]) {
      expect(parseAmount(text), text).toBeNull();
    }
  });

  it("reads 1.234 as a thousand and more, not as 1,23", () => {
    expect(parseAmount("1.234")).toBe(123400);
  });

  // The database keeps cents in a Postgres integer (largest 2 147 483 647).
  it("reads very large amounts, larger than the database holds", () => {
    expect(parseAmount("21.474.836,47")).toBe(2147483647);
    expect(parseAmount("30.000.000")).toBeGreaterThan(2147483647);
  });

  it("a Cost may be at most 1.000.000 €, well inside what the database holds", () => {
    expect(parseAmount("1.000.000")).toBe(MAX_AMOUNT);
    expect(MAX_AMOUNT).toBeLessThan(2147483647);
  });
});

describe("a Shared Cost's split", () => {
  it("always adds up to the total, to the cent", () => {
    const three = { mode: "equal" as const, shares: ["a", "b", "c"].map((studentId) => ({ studentId, value: null })) };
    for (const total of [0, 1, 2, 100, 101, 1000001, 2147483647]) {
      const parts = shareAmounts(total, three);
      expect(parts.reduce((s, p) => s + p.amount, 0), String(total)).toBe(total);
      expect(Math.max(...parts.map((p) => p.amount)) - Math.min(...parts.map((p) => p.amount))).toBeLessThanOrEqual(1);
    }
  });

  it("by percent must add up to 100 %, by amount to the total", () => {
    const shares = (a: number, b: number) => [
      { studentId: "a", value: a },
      { studentId: "b", value: b },
    ];
    expect(checkSplit(1000, { mode: "percent", shares: shares(6000, 4000) })).toBeNull();
    expect(checkSplit(1000, { mode: "percent", shares: shares(6000, 3999) })).toBe("percent-sum");
    expect(checkSplit(1000, { mode: "amount", shares: shares(600, 401) })).toBe("amount-sum");
    expect(checkSplit(1000, { mode: "equal", shares: [{ studentId: "a", value: null }] })).toBe("too-few");
  });
});

describe("money as shown", () => {
  it("in Croatian, with thousands and cents", () => {
    expect(formatMoney(0).replace(/\s/g, " ")).toBe("0,00 €");
    expect(formatMoney(123456).replace(/\s/g, " ")).toBe("1.234,56 €");
    expect(formatMoney(2147483647).replace(/\s/g, " ")).toBe("21.474.836,47 €");
  });
});

describe("dates across the end of a year", () => {
  it("a stay over New Year has its months in order", () => {
    expect(stayMonths("2026-11-20", "2027-02-03")).toEqual(["2026-11", "2026-12", "2027-01", "2027-02"]);
  });

  it("a Trip over New Year has its nights and days", () => {
    const trip = { startsOn: "2026-12-30", endsOn: "2027-01-02" };
    expect(tripNights(trip)).toBe(3);
    expect(tripDays(trip).map((d) => d.date)).toEqual(["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"]);
  });

  it("a Trip that ends before it starts, or outside the stay, is refused", () => {
    const stay = { arrivesOn: "2026-09-02", departsOn: "2027-01-20" };
    expect(checkTripDates(stay, "2026-11-15", "2026-11-13")).toBe("order");
    expect(checkTripDates(stay, "2027-01-19", "2027-01-22")).toBe("outside-stay");
    expect(checkTripDates(stay, "2026-12-30", "2027-01-02")).toBeNull();
  });

  it("nights are whole across a clock change (25 October 2026)", () => {
    expect(tripNights({ startsOn: "2026-10-24", endsOn: "2026-10-26" })).toBe(2);
  });
});
