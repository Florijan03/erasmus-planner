import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentStudent } from "@/lib/auth";
import { loadMyPlan } from "@/lib/my-plan";
import { CostsScreen } from "./screen";

export const metadata = { title: "Moji troškovi · Erasmus planer" };

export default function CostsPage() {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">Učitavam troškove…</p>}>
        <Costs />
      </Suspense>
    </main>
  );
}

async function Costs() {
  const student = await getCurrentStudent();
  const mine = await loadMyPlan(student);
  if (!mine) redirect("/");
  return <CostsScreen student={student} mine={mine} />;
}
