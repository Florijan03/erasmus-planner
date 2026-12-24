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
import { createTrip } from "@/app/putovanje/actions";
import { TripForm } from "@/app/putovanje/TripForm";
import { TripScreen } from "@/app/putovanje/[id]/screen";
import { TripsScreen } from "@/app/putovanja/screen";
import { OverviewScreen } from "@/app/screen";
import { CostForm } from "@/app/trosak/CostForm";
import { CostsScreen } from "@/app/troskovi/screen";
import { BACK_COSTS, BACK_HOME, BACK_TRIPS, Topbar } from "@/components/Topbar";
import { buildReport, reportCsv } from "@/lib/report";
import { stayMonths } from "@/plan";
import { me, myPlan, stayCategories, tripCategories } from "../fixtures";

const SCREENS = [
  "pregled",
  "prazno",
  "troskovi",
  "putovanja",
  "putovanje",
  "putovanje-solo",
  "novi-trosak",
  "zajednicki-trosak",
  "trosak-putovanja",
  "kategorije",
  "kos",
  "postavke",
  "novo-putovanje",
  "izvoz",
  "kopija-troska",
  "excel",
] as const;

export default function PreviewPage({ params }: PageProps<"/predlozak/[screen]">) {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <main className="page">
      <Suspense fallback={null}>
        <Preview params={params} />
      </Suspense>
    </main>
  );
}

async function Preview({ params }: Pick<PageProps<"/predlozak/[screen]">, "params">) {
  await connection(); // render per request, like the real (signed-in) screens
  const { screen } = await params;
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
      return <TripScreen student={me} mine={myPlan} tripCategories={tripCategories} tripId="sevilla" />;
    case "putovanje-solo":
      return <TripScreen student={me} mine={myPlan} tripCategories={tripCategories} tripId="madrid" />;
    case "novi-trosak":
      return (
        <>
          <Topbar student={me} back={BACK_HOME} />
          <h1 className="title page-title">Novi trošak</h1>
          <CostForm stay={stayForForm} categories={stayCategories} students={myPlan.stay.students} viewerId={me.id} />
        </>
      );
    case "zajednicki-trosak":
      return (
        <>
          <Topbar student={me} back={BACK_COSTS} />
          <h1 className="title page-title">Uredi trošak</h1>
          <CostForm stay={stayForForm} categories={stayCategories} students={myPlan.stay.students} viewerId={me.id} cost={rent} />
        </>
      );
    case "trosak-putovanja":
      return (
        <>
          <Topbar student={me} back={{ href: "/putovanje/sevilla", label: sevilla.name }} />
          <h1 className="title page-title">Trošak: Sevilla</h1>
          <CostForm stay={stayForForm} categories={tripCategories} students={myPlan.stay.students} viewerId={me.id} trip={sevilla} />
        </>
      );
    case "kategorije":
      return <CategoriesScreen student={me} categories={stayCategories} stay={myPlan.stay} />;
    case "kos":
      return <BinScreen student={me} mine={myPlan} tripCategories={tripCategories} />;
    case "postavke":
      return <SettingsScreen student={me} />;
    case "izvoz":
      return <ExportScreen student={me} mine={myPlan} report={buildReport(me, myPlan, tripCategories)} />;
    case "excel":
      return <pre style={{ whiteSpace: "pre-wrap", fontSize: 11 }}>{reportCsv(buildReport(me, myPlan, tripCategories))}</pre>;
    case "kopija-troska":
      return (
        <>
          <Topbar student={me} back={BACK_HOME} />
          <h1 className="title page-title">Kopija troška</h1>
          <CostForm stay={stayForForm} categories={stayCategories} students={myPlan.stay.students} viewerId={me.id} copyOf={rent} />
        </>
      );
    case "novo-putovanje":
      return (
        <>
          <Topbar student={me} back={BACK_TRIPS} />
          <h1 className="title page-title">Novo putovanje</h1>
          <TripForm action={createTrip} stay={myPlan.stay} viewerId={me.id} submitLabel="Napravi putovanje" />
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
