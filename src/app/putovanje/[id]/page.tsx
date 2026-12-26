import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentStudent } from "@/lib/auth";
import { listCategories } from "@/lib/categories";
import { loadMyPlan } from "@/lib/my-plan";
import { listPlanItems } from "@/lib/tripPlan";
import { liveTrips } from "@/plan";
import { TripScreen } from "./screen";


export default function TripPage({ params, searchParams }: PageProps<"/putovanje/[id]">) {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">…</p>}>
        <Trip params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Trip({ params, searchParams }: PageProps<"/putovanje/[id]">) {
  const [{ id }, { obavijest, prikaz }] = await Promise.all([params, searchParams]);
  const student = await getCurrentStudent();
  const [mine, tripCategories, planItems] = await Promise.all([
    loadMyPlan(student),
    listCategories(student, "trip"),
    listPlanItems(id),
  ]);
  if (!mine) redirect("/");
  if (!liveTrips(mine.plan).some((t) => t.id === id)) notFound();

  return (
    <TripScreen
      student={student}
      mine={mine}
      tripCategories={tripCategories}
      tripId={id}
      planItems={planItems}
      prikaz={typeof prikaz === "string" ? prikaz : undefined}
      obavijest={typeof obavijest === "string" ? obavijest : undefined}
    />
  );
}
