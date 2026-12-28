import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentStudent } from "@/lib/auth";
import { listCategories } from "@/lib/categories";
import { loadMyPlan } from "@/lib/my-plan";
import { buildReport } from "@/lib/report";
import { ExportScreen } from "./screen";


export default function ExportPage() {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">…</p>}>
        <Export />
      </Suspense>
    </main>
  );
}

async function Export() {
  const student = await getCurrentStudent();
  const mine = await loadMyPlan(student);
  if (!mine) redirect("/");
  const report = buildReport(student, mine, await listCategories(student, "trip"));
  return <ExportScreen student={student} mine={mine} report={report} />;
}
