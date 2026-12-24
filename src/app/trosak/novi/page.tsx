import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { BACK_HOME, Topbar } from "@/components/Topbar";
import { getCurrentStudent } from "@/lib/auth";
import { listCategories } from "@/lib/categories";
import { getMyStay } from "@/lib/stays";
import { getTrip } from "@/lib/trips";
import { stayMonths } from "@/plan";
import { CostForm } from "../CostForm";

export const metadata = { title: "Novi trošak · Erasmus planer" };

export default function NewCostPage({ searchParams }: PageProps<"/trosak/novi">) {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">Učitavam…</p>}>
        <NewCost searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

// ?putovanje=<id> adds the Cost to that Trip.
async function NewCost({ searchParams }: Pick<PageProps<"/trosak/novi">, "searchParams">) {
  const { putovanje } = await searchParams;
  const tripId = typeof putovanje === "string" ? putovanje : null;
  const student = await getCurrentStudent();
  const [stay, categories, trip] = await Promise.all([
    getMyStay(student.id),
    listCategories(student.id, tripId ? "trip" : "stay"),
    tripId ? getTrip(tripId) : null,
  ]);
  if (!stay) redirect("/");
  if (tripId && !trip) notFound();

  return (
    <>
      <Topbar student={student} back={trip ? { href: `/putovanje/${trip.id}`, label: trip.name } : BACK_HOME} />
      <h1 className="title page-title">{trip ? `Trošak: ${trip.name}` : "Novi trošak"}</h1>
      <CostForm
        stay={{ ...stay, months: stayMonths(stay.arrivesOn, stay.departsOn) }}
        categories={categories}
        students={stay.students}
        viewerId={student.id}
        trip={trip ?? undefined}
      />
    </>
  );
}
