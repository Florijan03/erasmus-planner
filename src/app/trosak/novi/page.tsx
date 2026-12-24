import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { BACK_HOME, Topbar } from "@/components/Topbar";
import { getCurrentStudent } from "@/lib/auth";
import { listCategories } from "@/lib/categories";
import { getCost } from "@/lib/costs";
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

// ?putovanje=<id> adds the Cost to that Trip; ?kopija=<id> starts from
// another Cost's values (on the same Trip, if it has one).
async function NewCost({ searchParams }: Pick<PageProps<"/trosak/novi">, "searchParams">) {
  const { putovanje, kopija } = await searchParams;
  const copyOf = typeof kopija === "string" ? await getCost(kopija) : null;
  if (typeof kopija === "string" && (!copyOf || copyOf.deletedAt)) notFound();
  const tripId = copyOf ? (copyOf.tripId ?? null) : typeof putovanje === "string" ? putovanje : null;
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
      <h1 className="title page-title">
        {copyOf ? "Kopija troška" : trip ? `Trošak: ${trip.name}` : "Novi trošak"}
      </h1>
      <CostForm
        stay={{ ...stay, months: stayMonths(stay.arrivesOn, stay.departsOn) }}
        categories={categories}
        students={stay.students}
        viewerId={student.id}
        trip={trip ?? undefined}
        copyOf={copyOf ?? undefined}
      />
    </>
  );
}
