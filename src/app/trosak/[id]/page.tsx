import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { BACK_COSTS, BACK_HOME, Topbar } from "@/components/Topbar";
import { getCurrentStudent } from "@/lib/auth";
import { listCategories } from "@/lib/categories";
import { getCost } from "@/lib/costs";
import { getMyStay } from "@/lib/stays";
import { getTrip } from "@/lib/trips";
import { canEditCost, stayMonths } from "@/plan";
import { CostForm } from "../CostForm";

export const metadata = { title: "Trošak · Erasmus planer" };

export default function EditCostPage({ params, searchParams }: PageProps<"/trosak/[id]">) {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">Učitavam…</p>}>
        <EditCost params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

// ?od=pregled: opened from the overview's month, so going back returns there.
async function EditCost({ params, searchParams }: PageProps<"/trosak/[id]">) {
  const [{ id }, { od }] = await Promise.all([params, searchParams]);
  const fromOverview = od === "pregled";
  const student = await getCurrentStudent();
  const [stay, cost] = await Promise.all([getMyStay(student.id), getCost(id)]);
  if (!stay) redirect("/");
  if (!cost || cost.deletedAt) notFound();
  const [categories, trip] = await Promise.all([
    listCategories(student.id, cost.tripId ? "trip" : "stay"),
    cost.tripId ? getTrip(cost.tripId) : null,
  ]);
  if (!canEditCost(cost, student.id, trip ? [trip] : [])) notFound();

  return (
    <>
      <Topbar
        student={student}
        back={
          trip ? { href: `/putovanje/${trip.id}`, label: trip.name } : fromOverview ? BACK_HOME : BACK_COSTS
        }
      />
      <h1 className="title page-title">Uredi trošak</h1>
      <CostForm
        stay={{ ...stay, months: stayMonths(stay.arrivesOn, stay.departsOn) }}
        categories={categories}
        students={stay.students}
        viewerId={student.id}
        cost={cost}
        returnTo={fromOverview ? "/" : undefined}
        trip={trip ?? undefined}
      />
    </>
  );
}
