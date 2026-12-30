import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { TripInk } from "@/components/TripInk";
import { Suspense } from "react";
import { BACK_COSTS, BACK_HOME, Topbar } from "@/components/Topbar";
import { dictionary } from "@/i18n/dictionary";
import { I18nProvider } from "@/i18n/I18n";
import { getCurrentStudent } from "@/lib/auth";
import { listCategories } from "@/lib/categories";
import { loadMyPlan } from "@/lib/my-plan";
import { costDetails, liveTrips } from "@/plan";
import { PaymentsProvider } from "@/components/Payments";
import { tripColour } from "@/components/tripColor";
import { CostScreen } from "./CostScreen";

export default function CostPage({ params, searchParams }: PageProps<"/trosak/[id]">) {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">…</p>}>
        <Cost params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

// One Cost with everything about it, reached by pulling its sheet up; "Uredi"
// top right edits it. ?od=pregled: opened from the overview's month.
async function Cost({ params, searchParams }: PageProps<"/trosak/[id]">) {
  const [{ id }, { od }] = await Promise.all([params, searchParams]);
  const fromOverview = od === "pregled";
  const student = await getCurrentStudent();
  const [mine, tripCategories] = await Promise.all([loadMyPlan(student), listCategories(student, "trip")]);
  if (!mine) redirect("/");
  const details = costDetails(mine.plan, student.id, id);
  if (!details) notFound();
  const { cost, trip } = details;
  const t = dictionary(student.language);
  const query = fromOverview ? "?od=pregled" : "";

  const colour = trip ? tripColour(liveTrips(mine.plan), trip.id) : undefined;
  return (
    <I18nProvider lang={student.language}>
      <TripInk colour={colour}>
      <Topbar
        student={student}
        back={trip ? { href: `/putovanje/${trip.id}`, label: trip.name } : fromOverview ? BACK_HOME : BACK_COSTS}
        action={details.canEdit ? { href: `/trosak/${cost.id}/uredi${query}`, label: t.costView.edit } : undefined}
        strip={colour}
      />
      {/* On a computer "Uredi" sits on the title's line (the bar above is hidden there). */}
      <div className="title-row">
        <h1 className="title page-title">{cost.name}</h1>
        {details.canEdit && (
          <Link href={`/trosak/${cost.id}/uredi${query}`} className="desk-only title-edit">
            {t.costView.edit}
          </Link>
        )}
      </div>
      <PaymentsProvider plan={mine.plan}>
      <CostScreen
        details={details}
        students={mine.stay.students}
        categories={[...mine.categories, ...tripCategories]}
        viewerId={student.id}
        plan={mine.plan}
        back={trip ? `/putovanje/${trip.id}` : fromOverview ? "/" : "/troskovi"}
      />
      </PaymentsProvider>
      </TripInk>
    </I18nProvider>
  );
}
