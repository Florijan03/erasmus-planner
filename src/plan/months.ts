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

export function monthName(month: MonthKey): string {
  return MONTH_NAMES[monthIndex(month)];
}

export function monthShortName(month: MonthKey): string {
  return MONTH_SHORT_NAMES[monthIndex(month)];
}

// When a Cost is paid, in words: "svaki mjesec, listopad – prosinac", "jednom, rujan".
export function describeRecurrence(r: Recurrence): string {
  if (r.kind === "one-off") return `jednom, ${monthName(r.month)}`;
  if (r.startMonth && r.endMonth) {
    return `svaki mjesec, ${monthName(r.startMonth)} – ${monthName(r.endMonth)}`;
  }
  if (r.startMonth) return `svaki mjesec, od ${MONTH_NAMES_GENITIVE[monthIndex(r.startMonth)]}`;
  if (r.endMonth) return `svaki mjesec, do ${MONTH_NAMES_GENITIVE[monthIndex(r.endMonth)]}`;
  return "svaki mjesec";
}

export function formatMonth(month: MonthKey): string {
  return `${monthName(month)} ${month.slice(0, 4)}.`;
}

export function formatDate(date: IsoDate): string {
  const [year, month, day] = parse(date);
  return `${day}. ${month}. ${year}.`;
}
