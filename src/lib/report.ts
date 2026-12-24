import "server-only";
import { exportRows, formatMonth, overview, type Cents, type ExportRow } from "@/plan";
import type { Student } from "./auth";
import type { CategoryWithOwner } from "./categories";
import type { MyPlan } from "./my-plan";

export type Report = {
  rows: (ExportRow & { categoryName: string })[];
  total: Cents;
  averagePerMonth: Cents;
  months: { month: string; label: string; total: Cents }[];
  byCategory: { name: string; total: Cents }[];
};

const SHARING = { personal: "osobni", shared: "zajednički", "per-person": "po osobi" } as const;
export function sharingLabel(sharing: ExportRow["sharing"]) {
  return SHARING[sharing];
}

// The Student's whole plan for printing or a spreadsheet: every Cost in every
// month, the month totals and the totals by Category (Trips as one line).
export function buildReport(student: Student, mine: MyPlan, tripCategories: CategoryWithOwner[]): Report {
  const tripNames = new Map(tripCategories.map((c) => [c.id, c.name]));
  const name = (id: string) => tripNames.get(id) ?? mine.categoryName(id);

  const plan = overview(mine.plan, student.id);
  const rows = exportRows(mine.plan, student.id).map((r) => ({ ...r, categoryName: name(r.categoryId) }));

  const byCategory = new Map<string, Cents>();
  for (const r of rows) {
    const key = r.tripName ? "Putovanja" : r.categoryName;
    byCategory.set(key, (byCategory.get(key) ?? 0) + r.amount);
  }

  return {
    rows,
    total: plan.total,
    averagePerMonth: plan.averagePerMonth,
    months: plan.months.map((m) => ({ month: m.month, label: formatMonth(m.month), total: m.total })),
    byCategory: [...byCategory]
      .map(([categoryName, total]) => ({ name: categoryName, total }))
      .sort((a, b) => b.total - a.total),
  };
}

// The report as a spreadsheet that opens straight in Excel set to Croatian:
// semicolons between columns, a decimal comma, and UTF-8 with a BOM so
// č, ć, š, ž and đ show correctly.
export function reportCsv(report: Report): string {
  const cell = (value: string) => (/[;"\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);
  const euros = (cents: number) => (cents / 100).toFixed(2).replace(".", ",");
  const lines = [
    ["Mjesec", "Kategorija", "Trošak", "Putovanje", "Vrsta", "Moj iznos (EUR)"],
    ...report.rows.map((r) => [
      formatMonth(r.month),
      r.categoryName,
      r.name,
      r.tripName ?? "",
      sharingLabel(r.sharing),
      euros(r.amount),
    ]),
    [],
    ["Ukupno za cijeli boravak", "", "", "", "", euros(report.total)],
    ["Prosječno na mjesec", "", "", "", "", euros(report.averagePerMonth)],
  ];
  return "\uFEFF" + lines.map((l) => l.map(cell).join(";")).join("\r\n");
}
