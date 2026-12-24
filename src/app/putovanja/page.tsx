import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentStudent } from "@/lib/auth";
import { loadMyPlan } from "@/lib/my-plan";
import { TripsScreen } from "./screen";

export const metadata = { title: "Putovanja · Erasmus planer" };

export default function TripsPage() {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">Učitavam putovanja…</p>}>
        <Trips />
      </Suspense>
    </main>
  );
}

async function Trips() {
  const student = await getCurrentStudent();
  const mine = await loadMyPlan(student);
  if (!mine) redirect("/");
  return <TripsScreen student={student} mine={mine} />;
}
