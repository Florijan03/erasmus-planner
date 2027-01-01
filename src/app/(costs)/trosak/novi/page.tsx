import { Fresh } from "@/components/Fresh";
import { TripInk } from "@/components/TripInk";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { BACK_COSTS, Topbar } from "@/components/Topbar";
import { getCurrentStudent } from "@/lib/auth";
import { listCategories } from "@/lib/categories";
import { getCost } from "@/lib/costs";
import { getMyStay } from "@/lib/stays";
import { getTrip, listTrips } from "@/lib/trips";
import { tripColour } from "@/components/tripColor";
import { getPlanItem } from "@/lib/tripPlan";
import { builtInCategoryName } from "@/i18n/builtInCategories";
import { stayMonths, planKindCategory } from "@/plan";
import { dictionary } from "@/i18n/dictionary";
import { I18nProvider } from "@/i18n/I18n";
import { CostForm } from "../CostForm";


export default function NewCostPage({ searchParams }: PageProps<"/trosak/novi">) {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">…</p>}>
        <NewCost searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

// ?putovanje=<id> adds the Cost to that Trip; ?kopija=<id> starts from
// another Cost's values (on the same Trip, if it has one); ?stavka=<id>
// starts from a Trip plan item's name, note and link (turned into a Cost).
async function NewCost({ searchParams }: Pick<PageProps<"/trosak/novi">, "searchParams">) {
  const { putovanje, kopija, stavka } = await searchParams;
  const item = typeof stavka === "string" ? await getPlanItem(stavka) : null;
  const copyOf = typeof kopija === "string" ? await getCost(kopija) : null;
  if (typeof kopija === "string" && (!copyOf || copyOf.deletedAt)) notFound();
  const tripId = copyOf ? (copyOf.tripId ?? null) : typeof putovanje === "string" ? putovanje : null;
  const student = await getCurrentStudent();
  const [stay, categories, trip] = await Promise.all([
    getMyStay(student.id),
    listCategories(student, tripId ? "trip" : "stay"),
    tripId ? getTrip(tripId) : null,
  ]);
  if (!stay) redirect("/");
  const trips = trip ? (await listTrips(stay.id)).filter((x) => !x.deletedAt) : [];
  if (tripId && !trip) notFound();

  const f = dictionary(student.language).costForm;
  // A plan item's Cost starts in the Built-in Trip Category for its kind.
  const kindCategory = item ? planKindCategory(item.kind) : null;
  const categoryId = kindCategory
    ? categories.find((c) => c.kind === "built-in" && c.name === builtInCategoryName(kindCategory, student.language))?.id
    : undefined;
  const colour = trip ? tripColour(trips, trip.id) : undefined;
  return (
    <I18nProvider lang={student.language}>
      <TripInk colour={colour}>
      <Topbar
        student={student}
        back={trip ? { href: `/putovanje/${trip.id}`, label: trip.name } : BACK_COSTS}
        strip={colour}
      />
      <h1 className="title page-title">{copyOf ? f.copyTitle : trip ? f.tripTitle(trip.name) : f.newTitle}</h1>
      <Fresh from={JSON.stringify([tripId, copyOf?.id, item?.id])}>
        <CostForm
          stay={{ ...stay, months: stayMonths(stay.arrivesOn, stay.departsOn) }}
          categories={categories}
          students={stay.students}
          viewerId={student.id}
          trip={trip ?? undefined}
          copyOf={copyOf ?? undefined}
          prefill={
            item && item.tripId === trip?.id
              ? { name: item.name, note: item.note ?? undefined, url: item.url ?? undefined, categoryId, planItemId: item.id }
              : undefined
          }
        />
      </Fresh>
      </TripInk>
    </I18nProvider>
  );
}
