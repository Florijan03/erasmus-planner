import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentStudent } from "@/lib/auth";
import { cityPlace } from "@/lib/geocode";
import { loadMyPlan } from "@/lib/my-plan";
import { liveTrips } from "@/plan";
import { TripEditScreen } from "./screen";

export default function TripEditPage({ params, searchParams }: PageProps<"/putovanje/[id]/uredi">) {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">…</p>}>
        <TripEdit params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function TripEdit({ params, searchParams }: PageProps<"/putovanje/[id]/uredi">) {
  const [{ id }, { greska, obavijest }] = await Promise.all([params, searchParams]);
  const student = await getCurrentStudent();
  const mine = await loadMyPlan(student);
  if (!mine) redirect("/");
  if (!liveTrips(mine.plan).some((t) => t.id === id)) notFound();

  return (
    <TripEditScreen
      student={student}
      mine={mine}
      tripId={id}
      home={await cityPlace(mine.stay.city)}
      greska={typeof greska === "string" ? greska : undefined}
      obavijest={typeof obavijest === "string" ? obavijest : undefined}
    />
  );
}
