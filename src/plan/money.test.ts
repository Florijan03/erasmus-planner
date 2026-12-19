import { describe, expect, it } from "vitest";
import { formatMoney, formatWholeEuros } from "@/plan";

// Intl puts non-breaking spaces between the number and the euro sign.
const normalise = (s: string) => s.replace(/\s/g, " ");

describe("formatMoney", () => {
  it("formats cents as Croatian euros", () => {
    expect(normalise(formatMoney(123456))).toBe("1.234,56 €");
  });

  it("formats zero", () => {
    expect(normalise(formatMoney(0))).toBe("0,00 €");
  });

  it("keeps cent precision", () => {
    expect(normalise(formatMoney(5))).toBe("0,05 €");
  });
});

describe("formatWholeEuros", () => {
  it("rounds to whole euros for compact displays", () => {
    expect(normalise(formatWholeEuros(291350))).toBe("2.914 €");
  });
});
