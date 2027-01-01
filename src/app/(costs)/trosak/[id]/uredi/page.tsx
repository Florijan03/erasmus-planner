import { Fresh } from "@/components/Fresh";
import { TripInk } from "@/components/TripInk";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Topbar } from "@/components/Topbar";
import { getCurrentStudent } from "@/lib/auth";
import { listCategories } from "@/lib/categories";
import { getCost } from "@/lib/costs";
import { getMyStay } from "@/lib/stays";
import { getTrip, listTrips } from "@/lib/trips";
import { tripColour } from "@/components/tripColor";
import { canEditCost, stayMonths } from "@/plan";
import { dictionary } from "@/i18n/dictionary";
import { I18nProvider } from "@/i18n/I18n";
import { CostForm } from "../../CostForm";


export default function EditCostPage({ params, searchParams }: PageProps<"/trosak/[id]/uredi">) {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">…</p>}>
        <EditCost params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

// Behind "Uredi" on a Cost. ?od=pregled: opened from the overview's month,
// so the Cost and then going back return there.
async function EditCost({ params, searchParams }: PageProps<"/trosak/[id]/uredi">) {
  const [{ id }, { od }] = await Promise.all([params, searchParams]);
  const fromOverview = od === "pregled";
  const student = await getCurrentStudent();
  const [stay, cost] = await Promise.all([getMyStay(student.id), getCost(id)]);
  if (!stay) redirect("/");
  if (!cost || cost.deletedAt) notFound();
  const [categories, trip, trips] = await Promise.all([
    listCategories(student, cost.tripId ? "trip" : "stay"),
    cost.tripId ? getTrip(cost.tripId) : null,
    cost.tripId ? listTrips(stay.id) : [],
  ]);
  if (!canEditCost(cost, student.id, trip ? [trip] : [])) notFound();
  const t = dictionary(student.language);

  const colour = trip ? tripColour(trips.filter((x) => !x.deletedAt), trip.id) : undefined;
  return (
    <I18nProvider lang={student.language}>
      <TripInk colour={colour}>
      <Topbar
        student={student}
        back={{
          href: `/trosak/${cost.id}${fromOverview ? "?od=pregled" : ""}`,
          label: cost.name || categories.find((c) => c.id === cost.categoryId)?.name || t.costForm.editTitle,
        }}
        strip={colour}
      />
      <h1 className="title page-title">{t.costForm.editTitle}</h1>
      <Fresh from={cost.id}>
        <CostForm
          stay={{ ...stay, months: stayMonths(stay.arrivesOn, stay.departsOn) }}
          categories={categories}
          students={stay.students}
          viewerId={student.id}
          cost={cost}
          returnTo={fromOverview ? "/" : undefined}
          trip={trip ?? undefined}
        />
      </Fresh>
      </TripInk>
    </I18nProvider>
  );
}
