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

export function monthName(month: MonthKey): string {
  return MONTH_NAMES[Number(month.slice(5, 7)) - 1];
}

export function formatMonth(month: MonthKey): string {
  return `${monthName(month)} ${month.slice(0, 4)}.`;
}

export function formatDate(date: IsoDate): string {
  const [year, month, day] = parse(date);
  return `${day}. ${month}. ${year}.`;
}
