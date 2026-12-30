import type { Cents } from "./money";

// The largest amount a Cost may have: 1.000.000,00 € (the database keeps
// cents in a Postgres integer, which ends at 21.474.836,47 €).
export const MAX_AMOUNT: Cents = 100_000_000;

const THOUSANDS = /^\d{1,3}(\.\d{3})+(,\d{1,2})?$/; // 1.234,56
const COMMA_DECIMAL = /^\d+(,\d{1,2})?$/; // 350,5
const DOT_DECIMAL = /^\d+\.\d{1,2}$/; // 12.50 (a phone keyboard may offer a dot)

// Reads an amount the way a Student types it in Croatian ("1.234,56", "350,5", "12.50")
// and returns cents, or null when it isn't a valid amount.
export function parseAmount(text: string): Cents | null {
  const value = text.replace(/[\s€]/g, "");
  let euros: string;
  let cents = "";
  if (THOUSANDS.test(value) || COMMA_DECIMAL.test(value)) {
    [euros, cents = ""] = value.replaceAll(".", "").split(",");
  } else if (DOT_DECIMAL.test(value)) {
    [euros, cents] = value.split(".");
  } else {
    return null;
  }
  return Number(euros) * 100 + Number(cents.padEnd(2, "0"));
}
