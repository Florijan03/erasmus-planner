import { describe, expect, it } from "vitest";
import { describeRecurrence, formatDate, formatMonth, monthName, monthShortName, stayMonths } from "@/plan";

describe("months of an Erasmus Stay", () => {
  it("counts a partial month as a full month", () => {
    expect(stayMonths("2026-09-02", "2027-01-20")).toEqual([
      "2026-09",
      "2026-10",
      "2026-11",
      "2026-12",
      "2027-01",
    ]);
  });

  it("gives one month when arrival and departure fall in the same month", () => {
    expect(stayMonths("2026-09-02", "2026-09-28")).toEqual(["2026-09"]);
  });

  it("gives no months when departure is before arrival", () => {
    expect(stayMonths("2026-10-01", "2026-09-30")).toEqual([]);
  });
});

describe("Croatian labels", () => {
  it("names months in Croatian", () => {
    expect(monthName("2026-09")).toBe("rujan");
    expect(monthName("2027-01")).toBe("siječanj");
  });

  it("shortens month names for the row of oranges", () => {
    expect(["2026-09", "2027-01", "2027-02", "2027-03"].map((m) => monthShortName(m))).toEqual(["ruj", "sij", "velj", "ožu"]);
  });

  it("describes when a Cost is paid", () => {
    expect(describeRecurrence({ kind: "monthly", startMonth: null, endMonth: null })).toBe("svaki mjesec");
    expect(describeRecurrence({ kind: "monthly", startMonth: "2026-10", endMonth: "2026-12" })).toBe(
      "svaki mjesec, listopad – prosinac",
    );
    expect(describeRecurrence({ kind: "monthly", startMonth: "2026-10", endMonth: null })).toBe(
      "svaki mjesec, od listopada",
    );
    expect(describeRecurrence({ kind: "monthly", startMonth: null, endMonth: "2026-12" })).toBe(
      "svaki mjesec, do prosinca",
    );
    expect(describeRecurrence({ kind: "one-off", month: "2026-09" })).toBe("jednom, rujan");
  });

  it("writes a month with its year", () => {
    expect(formatMonth("2026-10")).toBe("listopad 2026.");
  });

  it("writes dates the Croatian way", () => {
    expect(formatDate("2026-09-02")).toBe("2. 9. 2026.");
  });
});
