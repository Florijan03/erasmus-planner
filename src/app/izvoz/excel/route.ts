import { redirect } from "next/navigation";
import { getCurrentStudent } from "@/lib/auth";
import { listCategories } from "@/lib/categories";
import { loadMyPlan } from "@/lib/my-plan";
import { dictionary } from "@/i18n/dictionary";
import { buildReport, reportCsv } from "@/lib/report";

// The Student's plan as a file for Excel (see reportCsv).
export async function GET() {
  const student = await getCurrentStudent();
  const mine = await loadMyPlan(student);
  if (!mine) redirect("/");
  const report = buildReport(student, mine, await listCategories(student, "trip"));
  const prefix = dictionary(student.language).exportPlan.fileName;
  const file = `${prefix}-${mine.stay.city.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`;

  return new Response(reportCsv(report), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${file}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
