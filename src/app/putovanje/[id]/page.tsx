import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentStudent } from "@/lib/auth";
import { listCategories } from "@/lib/categories";
import { loadMyPlan } from "@/lib/my-plan";
import { liveTrips } from "@/plan";
import { TripScreen } from "./screen";

export const metadata = { title: "Putovanje · Erasmus planer" };

export default function TripPage({ params, searchParams }: PageProps<"/putovanje/[id]">) {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">Učitavam putovanje…</p>}>
        <Trip params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Trip({ params, searchParams }: PageProps<"/putovanje/[id]">) {
  const [{ id }, { greska, obavijest }] = await Promise.all([params, searchParams]);
  const student = await getCurrentStudent();
  const [mine, tripCategories] = await Promise.all([
    loadMyPlan(student),
    listCategories(student.id, "trip"),
  ]);
  if (!mine) redirect("/");
  if (!liveTrips(mine.plan).some((t) => t.id === id)) notFound();

  return (
    <TripScreen
      student={student}
      mine={mine}
      tripCategories={tripCategories}
      tripId={id}
      greska={typeof greska === "string" ? greska : undefined}
      obavijest={typeof obavijest === "string" ? obavijest : undefined}
    />
  );
}
