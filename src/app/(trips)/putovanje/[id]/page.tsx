import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentStudent } from "@/lib/auth";
import { listCategories } from "@/lib/categories";
import { loadMyPlan } from "@/lib/my-plan";
import { listPlanItems } from "@/lib/tripPlan";
import { cityPlace, searchPlaces } from "@/lib/geocode";
import { liveTrips, needsPlace } from "@/plan";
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
  const [{ id }, { obavijest, prikaz, stavka, premjesteno }] = await Promise.all([params, searchParams]);
  const student = await getCurrentStudent();
  const [mine, tripCategories, planItems] = await Promise.all([
    loadMyPlan(student),
    listCategories(student, "trip"),
    listPlanItems(id),
  ]);
  if (!mine) redirect("/");
  const trip = liveTrips(mine.plan).find((t) => t.id === id);
  if (!trip) notFound();
  // Asked where it goes, with what its name finds, until someone answers.
  const [home, placeSuggestions] = await Promise.all([
    cityPlace(mine.stay.city),
    needsPlace(trip) ? searchPlaces(trip.name, student.language) : [],
  ]);

  return (
    <TripScreen
      student={student}
      mine={mine}
      tripCategories={tripCategories}
      tripId={id}
      planItems={planItems}
      home={home}
      placeSuggestions={placeSuggestions}
      prikaz={typeof prikaz === "string" ? prikaz : undefined}
      stavka={typeof stavka === "string" ? stavka : undefined}
      premjesteno={typeof premjesteno === "string" ? premjesteno : undefined}
      obavijest={typeof obavijest === "string" ? obavijest : undefined}
    />
  );
}
