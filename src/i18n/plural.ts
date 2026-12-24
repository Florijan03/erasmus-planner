import type { Language } from "@/plan";

// Croatian has three forms (1 trošak, 2 troška, 5 troškova); English two.
export function plural(lang: Language, n: number, forms: [one: string, few: string, many: string] | [one: string, other: string]) {
  if (lang === "en" || forms.length === 2) return n === 1 ? forms[0] : forms[forms.length - 1];
  if (n % 10 === 1 && n % 100 !== 11) return forms[0];
  if (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) return forms[1];
  return forms[2];
}
