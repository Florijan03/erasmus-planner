import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentStudent } from "@/lib/auth";
import { cityPlace } from "@/lib/geocode";
import { loadMyPlan } from "@/lib/my-plan";
import { TripsScreen } from "./screen";


export default function TripsPage() {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">…</p>}>
        <Trips />
      </Suspense>
    </main>
  );
}

async function Trips() {
  const student = await getCurrentStudent();
  const mine = await loadMyPlan(student);
  if (!mine) redirect("/");
  return <TripsScreen student={student} mine={mine} home={await cityPlace(mine.stay.city)} />;
}
