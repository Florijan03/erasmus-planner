// Money is always an integer number of euro cents, so totals never drift
// through floating-point rounding.
export type Cents = number;

const euros = new Intl.NumberFormat("hr-HR", {
  style: "currency",
  currency: "EUR",
});

const wholeEuros = new Intl.NumberFormat("hr-HR", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

/** 123456 → "1.234,56 €" */
export function formatMoney(amount: Cents): string {
  return euros.format(amount / 100);
}

/** 291350 → "2.914 €", for places with little room, such as inside an orange. */
export function formatWholeEuros(amount: Cents): string {
  return wholeEuros.format(Math.round(amount / 100));
}
