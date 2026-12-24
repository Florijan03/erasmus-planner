import type { Language } from "./language";

// Money is always an integer number of euro cents, so totals never drift
// through floating-point rounding.
export type Cents = number;

// Croatian: "1.234,56 €"; English (Irish, for the euro): "€1,234.56".
const LOCALES: Record<Language, string> = { hr: "hr-HR", en: "en-IE" };

const euros = Object.fromEntries(
  Object.entries(LOCALES).map(([lang, locale]) => [
    lang,
    new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" }),
  ]),
) as Record<Language, Intl.NumberFormat>;

const wholeEuros = Object.fromEntries(
  Object.entries(LOCALES).map(([lang, locale]) => [
    lang,
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "EUR",
      maximumFractionDigits: 0,
      minimumFractionDigits: 0,
    }),
  ]),
) as Record<Language, Intl.NumberFormat>;

/** 123456 → "1.234,56 €" (or "€1,234.56" in English) */
export function formatMoney(amount: Cents, lang: Language = "hr"): string {
  return euros[lang].format(amount / 100);
}

/** 291350 → "2.914 €", for places with little room, such as inside an orange. */
export function formatWholeEuros(amount: Cents, lang: Language = "hr"): string {
  return wholeEuros[lang].format(Math.round(amount / 100));
}
