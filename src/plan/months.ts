import type { Language } from "./language";
import type { Recurrence } from "./overview";

// A calendar date as stored in the database: "2026-09-02".
export type IsoDate = string;
// A calendar month: "2026-09". Sorts and compares as a plain string.
export type MonthKey = string;

const MONTH_NAMES = [
  "siječanj",
  "veljača",
  "ožujak",
  "travanj",
  "svibanj",
  "lipanj",
  "srpanj",
  "kolovoz",
  "rujan",
  "listopad",
  "studeni",
  "prosinac",
];

// "od listopada", "do prosinca"
const MONTH_NAMES_GENITIVE = [
  "siječnja",
  "veljače",
  "ožujka",
  "travnja",
  "svibnja",
  "lipnja",
  "srpnja",
  "kolovoza",
  "rujna",
  "listopada",
  "studenog",
  "prosinca",
];

const MONTH_SHORT_NAMES = ["sij", "velj", "ožu", "tra", "svi", "lip", "srp", "kol", "ruj", "lis", "stu", "pro"];

const ENGLISH_MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function parse(date: IsoDate): [year: number, month: number, day: number] {
  const [year, month, day] = date.split("-").map(Number);
  return [year, month, day];
}

// The months an Erasmus Stay covers. A month the stay only partly spans
// counts as a full month, so the plan stays on the safe side.
export function stayMonths(arrivesOn: IsoDate, departsOn: IsoDate): MonthKey[] {
  let [year, month] = parse(arrivesOn);
  const [lastYear, lastMonth] = parse(departsOn);
  const months: MonthKey[] = [];
  while (year < lastYear || (year === lastYear && month <= lastMonth)) {
    months.push(`${year}-${String(month).padStart(2, "0")}`);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return months;
}

function monthIndex(month: MonthKey) {
  return Number(month.slice(5, 7)) - 1;
}

export function monthName(month: MonthKey, lang: Language = "hr"): string {
  return (lang === "en" ? ENGLISH_MONTHS : MONTH_NAMES)[monthIndex(month)];
}

export function monthShortName(month: MonthKey, lang: Language = "hr"): string {
  return lang === "en" ? ENGLISH_MONTHS[monthIndex(month)].slice(0, 3) : MONTH_SHORT_NAMES[monthIndex(month)];
}

// When a Cost is paid, in words: "svaki mjesec, listopad – prosinac",
// "jednom, rujan"; in English "every month, October – December", "once, September".
export function describeRecurrence(r: Recurrence, lang: Language = "hr"): string {
  const en = lang === "en";
  const name = (m: MonthKey) => monthName(m, lang);
  const every = en ? "every month" : "svaki mjesec";
  if (r.kind === "one-off") return `${en ? "once" : "jednom"}, ${name(r.month)}`;
  if (r.startMonth && r.endMonth) return `${every}, ${name(r.startMonth)} – ${name(r.endMonth)}`;
  if (r.startMonth) {
    return en ? `${every}, from ${name(r.startMonth)}` : `${every}, od ${MONTH_NAMES_GENITIVE[monthIndex(r.startMonth)]}`;
  }
  if (r.endMonth) {
    return en ? `${every}, until ${name(r.endMonth)}` : `${every}, do ${MONTH_NAMES_GENITIVE[monthIndex(r.endMonth)]}`;
  }
  return every;
}

export function formatMonth(month: MonthKey, lang: Language = "hr"): string {
  return lang === "en" ? `${monthName(month, lang)} ${month.slice(0, 4)}` : `${monthName(month)} ${month.slice(0, 4)}.`;
}

// "2. 9. 2026." in Croatian, "2 Sep 2026" in English.
export function formatDate(date: IsoDate, lang: Language = "hr"): string {
  const [year, month, day] = parse(date);
  return lang === "en" ? `${day} ${ENGLISH_MONTHS[month - 1].slice(0, 3)} ${year}` : `${day}. ${month}. ${year}.`;
}
