import { describe, expect, it } from "vitest";
import { parseAmount } from "@/plan";

describe("reading an amount typed by a Student", () => {
  it.each([
    ["350", 35000],
    ["350,5", 35050],
    ["350,55", 35055],
    ["1.234,56", 123456],
    ["12.50", 1250],
    [" 7 € ", 700],
    ["0", 0],
  ])("reads %j as %i cents", (text, cents) => {
    expect(parseAmount(text)).toBe(cents);
  });

  it.each(["", "abc", "-5", "1,234", "3,555", "1.2.3"])("rejects %j", (text) => {
    expect(parseAmount(text)).toBeNull();
  });
});
