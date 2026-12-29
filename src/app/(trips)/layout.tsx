import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Panes } from "@/components/Panes";
import { getCurrentStudent } from "@/lib/auth";
import { cityPlace } from "@/lib/geocode";
import { loadMyPlan } from "@/lib/my-plan";
import { listPlanItemsOf } from "@/lib/tripPlan";
import { liveTrips } from "@/plan";
import { TripsScreen } from "./putovanja/screen";

// Putovanja (timeline, calendar or map), kept beside a Trip and its forms on
// a computer (see Panes).
export default function TripsLayout({ children }: LayoutProps<"/">) {
  return (
    <Panes
      kind="trips"
      list={
        <main className="page">
          <Suspense fallback={<p className="skeleton">…</p>}>
            <Trips />
          </Suspense>
        </main>
      }
    >
      {children}
    </Panes>
  );
}

async function Trips() {
  const student = await getCurrentStudent();
  const mine = await loadMyPlan(student);
  if (!mine) redirect("/");
  const [home, planItems] = await Promise.all([
    cityPlace(mine.stay.city),
    listPlanItemsOf(liveTrips(mine.plan).map((trip) => trip.id)),
  ]);
  return <TripsScreen student={student} mine={mine} home={home} planItems={planItems} />;
}
