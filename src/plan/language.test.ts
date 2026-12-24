import { describe, expect, it } from "vitest";
import {
  describeRecurrence,
  formatDate,
  formatMoney,
  formatMonth,
  formatWholeEuros,
  monthName,
  monthShortName,
} from "@/plan";

const normalise = (s: string) => s.replace(/\s/g, " ");

describe("the plan in English", () => {
  it("names months in English", () => {
    expect(monthName("2026-09", "en")).toBe("September");
    expect(monthShortName("2027-01", "en")).toBe("Jan");
    expect(formatMonth("2026-10", "en")).toBe("October 2026");
  });

  it("writes dates the English way", () => {
    expect(formatDate("2026-09-02", "en")).toBe("2 Sep 2026");
  });

  it("writes euros the English way", () => {
    expect(normalise(formatMoney(123456, "en"))).toBe("€1,234.56");
    expect(normalise(formatWholeEuros(291350, "en"))).toBe("€2,914");
  });

  it("describes when a Cost is paid", () => {
    expect(describeRecurrence({ kind: "monthly", startMonth: null, endMonth: null }, "en")).toBe("every month");
    expect(describeRecurrence({ kind: "monthly", startMonth: "2026-10", endMonth: "2026-12" }, "en")).toBe(
      "every month, October – December",
    );
    expect(describeRecurrence({ kind: "monthly", startMonth: "2026-10", endMonth: null }, "en")).toBe(
      "every month, from October",
    );
    expect(describeRecurrence({ kind: "monthly", startMonth: null, endMonth: "2026-12" }, "en")).toBe(
      "every month, until December",
    );
    expect(describeRecurrence({ kind: "one-off", month: "2026-09" }, "en")).toBe("once, September");
  });

  it("stays Croatian by default", () => {
    expect(monthName("2026-09")).toBe("rujan");
    expect(normalise(formatMoney(123456))).toBe("1.234,56 €");
  });
});
