// PREVIEW ONLY: the app's screens with made-up data, for checking the design
// without signing in. Exists only in development (`npm run dev`).
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { BinScreen } from "@/app/kos/screen";
import { CategoriesScreen } from "@/app/kategorije/screen";
import { ExportScreen } from "@/app/izvoz/screen";
import { SettingsScreen } from "@/app/postavke/screen";
import { Fresh } from "@/components/Fresh";
import { TripEditScreen } from "@/app/putovanje/[id]/uredi/screen";
import { CostScreen } from "@/app/trosak/[id]/CostScreen";
import { MoreScreen } from "@/app/vise/screen";
import { createTrip } from "@/app/putovanje/actions";
import { TripForm } from "@/app/putovanje/TripForm";
import { TripScreen } from "@/app/putovanje/[id]/screen";
import { TripsScreen } from "@/app/putovanja/screen";
import { OverviewScreen } from "@/app/screen";
import { CostForm } from "@/app/trosak/CostForm";
import { CostsScreen } from "@/app/troskovi/screen";
import { BACK_COSTS, BACK_TRIPS, Topbar } from "@/components/Topbar";
import { buildReport, reportCsv } from "@/lib/report";
import { categoryUsage, costDetails, planKindCategory, stayMonths } from "@/plan";
import { builtInCategoryName } from "@/i18n/builtInCategories";
import { dictionary } from "@/i18n/dictionary";
import { I18nProvider } from "@/i18n/I18n";
import { fixturesIn, sevillaPlan } from "../fixtures";

const SCREENS = [
  "pregled",
  "prazno",
  "troskovi",
  "putovanja",
  "putovanje",
  "putovanje-solo",
  "uredi-putovanje",
  "plan-putovanja",
  "trosak-iz-plana",
  "trosak",
  "novi-trosak",
  "zajednicki-trosak",
  "trosak-putovanja",
  "kategorije",
  "kos",
  "postavke",
  "vise",
  "novo-putovanje",
  "izvoz",
  "kopija-troska",
  "excel",
] as const;

// ?jezik=en shows the screen in English.
export default function PreviewPage({ params, searchParams }: PageProps<"/predlozak/[screen]">) {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <main className="page">
      <Suspense fallback={null}>
        <Preview params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Preview({ params, searchParams }: PageProps<"/predlozak/[screen]">) {
  await connection(); // render per request, like the real (signed-in) screens
  const [{ screen }, { jezik }] = await Promise.all([params, searchParams]);
  const lang = jezik === "en" ? "en" : "hr";
  const { me, myPlan, stayCategories, tripCategories } = fixturesIn(lang);
  return <I18nProvider lang={lang}>{render(screen, me, myPlan, stayCategories, tripCategories)}</I18nProvider>;
}

function render(
  screen: string,
  me: ReturnType<typeof fixturesIn>["me"],
  myPlan: ReturnType<typeof fixturesIn>["myPlan"],
  stayCategories: ReturnType<typeof fixturesIn>["stayCategories"],
  tripCategories: ReturnType<typeof fixturesIn>["tripCategories"],
) {
  const t = dictionary(me.language);
  const stayForForm = { ...myPlan.stay, months: stayMonths(myPlan.stay.arrivesOn, myPlan.stay.departsOn) };
  const sevilla = myPlan.plan.trips!.find((t) => t.id === "sevilla")!;
  const rent = myPlan.plan.costs[0];

  switch (screen as (typeof SCREENS)[number]) {
    case "pregled":
      return <OverviewScreen student={me} mine={myPlan} />;
    case "prazno":
      return <OverviewScreen student={{ ...me, isAdmin: false }} mine={null} />;
    case "troskovi":
      return <CostsScreen student={me} mine={myPlan} />;
    case "putovanja":
      return <TripsScreen student={me} mine={myPlan} />;
    case "putovanje":
      return <TripScreen student={me} mine={myPlan} tripCategories={tripCategories} tripId="sevilla" planItems={sevillaPlan} />;
    case "trosak-iz-plana": {
      const item = sevillaPlan.find((i) => i.id === "p4")!;
      const food = tripCategories.find((c) => c.name === builtInCategoryName(planKindCategory(item.kind)!, me.language));
      return (
        <CostForm
          stay={stayForForm}
          categories={tripCategories}
          students={myPlan.stay.students}
          viewerId={me.id}
          trip={myPlan.plan.trips!.find((tr) => tr.id === "sevilla")}
          prefill={{ name: item.name, note: item.note ?? undefined, categoryId: food?.id }}
        />
      );
    }
    case "plan-putovanja":
      return <TripScreen student={me} mine={myPlan} tripCategories={tripCategories} tripId="sevilla" planItems={sevillaPlan} prikaz="plan" />;
    case "uredi-putovanje":
      return <TripEditScreen student={me} mine={myPlan} tripId="sevilla" />;
    case "trosak": {
      const details = costDetails(myPlan.plan, me.id, "c1")!;
      return (
        <>
          <Topbar student={me} back={BACK_COSTS} action={{ href: "/trosak/c1/uredi", label: t.costView.edit }} />
          <h1 className="title page-title">{details.cost.name}</h1>
          <CostScreen
            details={details}
            students={myPlan.stay.students}
            categories={[...stayCategories, ...tripCategories]}
            viewerId={me.id}
            stayMonths={stayMonths(myPlan.stay.arrivesOn, myPlan.stay.departsOn)}
            back="/troskovi"
          />
        </>
      );
    }
    case "putovanje-solo":
      return <TripScreen student={me} mine={myPlan} tripCategories={tripCategories} tripId="madrid" planItems={[]} />;
    case "novi-trosak":
      return (
        <>
          <Topbar student={me} back={BACK_COSTS} />
          <h1 className="title page-title">{t.costForm.newTitle}</h1>
          <Fresh>
            <CostForm stay={stayForForm} categories={stayCategories} students={myPlan.stay.students} viewerId={me.id} />
          </Fresh>
        </>
      );
    case "zajednicki-trosak":
      return (
        <>
          <Topbar student={me} back={BACK_COSTS} />
          <h1 className="title page-title">{t.costForm.editTitle}</h1>
          <CostForm stay={stayForForm} categories={stayCategories} students={myPlan.stay.students} viewerId={me.id} cost={rent} />
        </>
      );
    case "trosak-putovanja":
      return (
        <>
          <Topbar student={me} back={{ href: "/putovanje/sevilla", label: sevilla.name }} />
          <h1 className="title page-title">{t.costForm.tripTitle(sevilla.name)}</h1>
          <CostForm stay={stayForForm} categories={tripCategories} students={myPlan.stay.students} viewerId={me.id} trip={sevilla} />
        </>
      );
    case "kategorije":
      return <CategoriesScreen
          student={me}
          categories={stayCategories}
          stay={myPlan.stay}
          usage={categoryUsage(myPlan.plan, me.id)}
        />;
    case "kos":
      return <BinScreen student={me} mine={myPlan} tripCategories={tripCategories} />;
    case "vise":
      return <MoreScreen student={me} />;
    case "postavke":
      return <SettingsScreen student={me} />;
    case "izvoz":
      return <ExportScreen student={me} mine={myPlan} report={buildReport(me, myPlan, tripCategories)} />;
    case "excel":
      return <pre style={{ whiteSpace: "pre-wrap", fontSize: 11 }}>{reportCsv(buildReport(me, myPlan, tripCategories))}</pre>;
    case "kopija-troska":
      return (
        <>
          <Topbar student={me} back={BACK_COSTS} />
          <h1 className="title page-title">{t.costForm.copyTitle}</h1>
          <CostForm stay={stayForForm} categories={stayCategories} students={myPlan.stay.students} viewerId={me.id} copyOf={rent} />
        </>
      );
    case "novo-putovanje":
      return (
        <>
          <Topbar student={me} back={BACK_TRIPS} />
          <h1 className="title page-title">{t.trip.newTitle}</h1>
          <Fresh>
            <TripForm action={createTrip} stay={myPlan.stay} viewerId={me.id} lang={me.language} submitLabel={t.trip.create} />
          </Fresh>
        </>
      );
    default:
      return (
        <ul>
          {SCREENS.map((s) => (
            <li key={s}>
              <Link href={`/predlozak/${s}`}>{s}</Link>
            </li>
          ))}
        </ul>
      );
  }
}
