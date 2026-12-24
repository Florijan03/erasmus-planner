import { Suspense } from "react";
import { getCurrentStudent } from "@/lib/auth";
import { loadMyPlan } from "@/lib/my-plan";
import { OverviewScreen } from "./screen";

export default function OverviewPage() {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">Učitavam tvoj plan…</p>}>
        <Overview />
      </Suspense>
    </main>
  );
}

async function Overview() {
  const student = await getCurrentStudent();
  return <OverviewScreen student={student} mine={await loadMyPlan(student)} />;
}
