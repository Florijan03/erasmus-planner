import "server-only";
import { dictionary } from "@/i18n/dictionary";
import { exportRows, formatMonth, overview, type Cents, type ExportRow, type Language } from "@/plan";
import type { Student } from "./auth";
import type { CategoryWithOwner } from "./categories";
import type { MyPlan } from "./my-plan";

export type Report = {
  lang: Language;
  rows: (ExportRow & { categoryName: string })[];
  total: Cents;
  averagePerMonth: Cents;
  months: { month: string; label: string; total: Cents }[];
  byCategory: { name: string; total: Cents }[];
};

// The Student's whole plan for printing or a spreadsheet, in their language:
// every Cost in every month, the month totals and the totals by Category
// (Trips as one line).
export function buildReport(student: Student, mine: MyPlan, tripCategories: CategoryWithOwner[]): Report {
  const lang = student.language;
  const t = dictionary(lang).exportPlan;
  const tripNames = new Map(tripCategories.map((c) => [c.id, c.name]));
  const name = (id: string) => tripNames.get(id) ?? mine.categoryName(id);

  const plan = overview(mine.plan, student.id);
  const rows = exportRows(mine.plan, student.id).map((r) => ({ ...r, categoryName: name(r.categoryId) }));

  const byCategory = new Map<string, Cents>();
  for (const r of rows) {
    const key = r.tripName ? t.trips : r.categoryName;
    byCategory.set(key, (byCategory.get(key) ?? 0) + r.amount);
  }

  return {
    lang,
    rows,
    total: plan.total,
    averagePerMonth: plan.averagePerMonth,
    months: plan.months.map((m) => ({ month: m.month, label: formatMonth(m.month, lang), total: m.total })),
    byCategory: [...byCategory]
      .map(([categoryName, total]) => ({ name: categoryName, total }))
      .sort((a, b) => b.total - a.total),
  };
}

// The report as a spreadsheet that opens straight in Excel set to the same
// language: in Croatian, semicolons between columns and a decimal comma; in
// English, commas and a decimal point. UTF-8 with a BOM so č, ć, š, ž and đ show.
export function reportCsv(report: Report): string {
  const t = dictionary(report.lang).exportPlan;
  const [separator, decimal] = report.lang === "en" ? [",", "."] : [";", ","];
  const cell = (value: string) =>
    value.includes(separator) || /["\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
  const euros = (cents: number) => (cents / 100).toFixed(2).replace(".", decimal);
  const lines = [
    t.columns,
    ...report.rows.map((r) => [
      formatMonth(r.month, report.lang),
      r.categoryName,
      r.name,
      r.tripName ?? "",
      t.sharing[r.sharing],
      euros(r.amount),
    ]),
    [],
    [t.totalRow, "", "", "", "", euros(report.total)],
    [t.averageRow, "", "", "", "", euros(report.averagePerMonth)],
  ];
  return "﻿" + lines.map((l) => l.map(cell).join(separator)).join("\r\n");
}
