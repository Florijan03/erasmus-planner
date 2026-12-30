// PREVIEW ONLY: the app's screens with made-up data, for checking the design
// without signing in. Exists only in development (`npm run dev`).
import { TripInk } from "@/components/TripInk";
import { tripColour } from "@/components/tripColor";
import { liveTrips } from "@/plan";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { BinScreen } from "@/app/(more)/kos/screen";
import { CategoriesScreen } from "@/app/(more)/kategorije/screen";
import { ExportScreen } from "@/app/(more)/izvoz/screen";
import { SettingsScreen } from "@/app/(more)/postavke/screen";
import { Fresh } from "@/components/Fresh";
import { TripMap } from "@/components/TripMap";
import { otherTrips, tripsToPick } from "@/components/tripColor";
import { TripEditScreen } from "@/app/(trips)/putovanje/[id]/uredi/screen";
import { CostScreen } from "@/app/(costs)/trosak/[id]/CostScreen";
import { MoreScreen } from "@/app/(more)/vise/screen";
import { createTrip } from "@/app/(trips)/putovanje/actions";
import { TripForm } from "@/app/(trips)/putovanje/TripForm";
import { TripScreen } from "@/app/(trips)/putovanje/[id]/screen";
import { TripsScreen } from "@/app/(trips)/putovanja/screen";
import { OverviewScreen } from "@/app/screen";
import { CostForm } from "@/app/(costs)/trosak/CostForm";
import { CostsScreen } from "@/app/(costs)/troskovi/screen";
import { BACK_COSTS, BACK_TRIPS, Topbar } from "@/components/Topbar";
import { buildReport, reportCsv } from "@/lib/report";
import { categoryUsage, costDetails, planKindCategory, stayMonths } from "@/plan";
import { builtInCategoryName } from "@/i18n/builtInCategories";
import { dictionary } from "@/i18n/dictionary";
import { I18nProvider } from "@/i18n/I18n";
import { DeskBarView } from "@/components/DeskBarView";
import { PanePickView } from "@/components/PanePick";
import { Panes } from "@/components/Panes";
import { fixturesIn, paidPlan, sevillaPlan, valencia } from "../fixtures";

const SCREENS = [
  "pregled",
  "pregled-placeno",
  "putovanje-placeno",
  "prazno",
  "troskovi",
  "putovanja",
  "karta-putovanja",
  "mapa-kartica",
  "mapa-cijela",
  "mapa-mala",
  "putovanje",
  "putovanje-solo",
  "uredi-putovanje",
  "putovanje-bez-datuma",
  "uredi-bez-datuma",
  "plan-putovanja",
  "plan-premjesteno",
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
  "putovanje-s-karte",
  "izvoz",
  "kopija-troska",
  "excel",
] as const;

type Desk = ["costs" | "trips" | "more", string, "index" | "detail" | "form", string | null];
const DESK: Record<string, Desk> = {
  "desk-troskovi": ["costs", "troskovi", "index", null],
  "desk-trosak": ["costs", "troskovi", "detail", "trosak"],
  "desk-novi-trosak": ["costs", "troskovi", "form", "novi-trosak"],
  "desk-zajednicki-trosak": ["costs", "troskovi", "form", "zajednicki-trosak"],
  "desk-trosak-putovanja": ["costs", "troskovi", "form", "trosak-putovanja"],
  "desk-putovanja": ["trips", "putovanja", "index", null],
  "desk-putovanje": ["trips", "putovanja", "detail", "putovanje"],
  "desk-plan": ["trips", "putovanja", "detail", "plan-putovanja"],
  "desk-premjesteno": ["trips", "putovanja", "detail", "plan-premjesteno"],
  "desk-karta": ["trips", "karta-putovanja", "detail", "putovanje"],
  "desk-bez-datuma": ["trips", "putovanja", "detail", "putovanje-bez-datuma"],
  "desk-novo-putovanje": ["trips", "putovanja", "form", "novo-putovanje"],
  "desk-uredi-putovanje": ["trips", "putovanja", "form", "uredi-putovanje"],
  "desk-vise": ["more", "vise", "index", null],
  "desk-kategorije": ["more", "vise", "detail", "kategorije"],
  "desk-kos": ["more", "vise", "detail", "kos"],
  "desk-izvoz": ["more", "vise", "detail", "izvoz"],
  "desk-postavke": ["more", "vise", "detail", "postavke"],
};
const PICK = { costs: "cost", trips: "trip", more: "more" } as const;

// ?jezik=en shows the screen in English.
export default function PreviewPage({ params, searchParams }: PageProps<"/predlozak/[screen]">) {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <>
      <I18nProvider lang="hr">
        <DeskBarView name="Ana" email="ana.horvat@gmail.com" isAdmin trips={tripsToPick(fixturesIn("hr").myPlan.plan.trips ?? [])} />
      </I18nProvider>
      <Suspense fallback={null}>
        <Preview params={params} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Preview({ params, searchParams }: PageProps<"/predlozak/[screen]">) {
  await connection(); // render per request, like the real (signed-in) screens
  const [{ screen }, { jezik }] = await Promise.all([params, searchParams]);
  const lang = jezik === "en" ? "en" : "hr";
  const { me, myPlan, stayCategories, tripCategories } = fixturesIn(lang);
  const screenOf = (name: string) => render(name, me, myPlan, stayCategories, tripCategories);
  // desk-…: a screen as a computer shows it, beside its list (see Panes).
  const desk = DESK[screen];
  if (desk) {
    const [kind, list, shown, main] = desk;
    return (
      <I18nProvider lang={lang}>
        <Panes kind={kind} shown={shown} list={<main className="page">{screenOf(list)}</main>}>
          <main className="page">{main ? screenOf(main) : <PanePickView what={PICK[kind]} lang={lang} />}</main>
        </Panes>
      </I18nProvider>
    );
  }
  return (
    <I18nProvider lang={lang}>
      <main className="page">{screenOf(screen)}</main>
    </I18nProvider>
  );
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
    case "pregled-placeno":
      return <OverviewScreen student={me} mine={{ ...myPlan, plan: { ...myPlan.plan, payments: paidPlan.plan.payments } }} />;
    case "putovanje-placeno":
      return <TripScreen student={me} mine={{ ...myPlan, plan: { ...myPlan.plan, payments: paidPlan.plan.payments } }} tripCategories={tripCategories} tripId="madrid" planItems={[]} home={valencia} placeSuggestions={[]} />;
    case "prazno":
      return <OverviewScreen student={{ ...me, isAdmin: false }} mine={null} />;
    case "troskovi":
      return <CostsScreen student={me} mine={myPlan} />;
    case "putovanja":
      return <TripsScreen student={me} mine={myPlan} home={valencia} />;
    // Bare maps for design mockups (Kora's trip colours).
    case "mapa-kartica":
    case "mapa-cijela":
    case "mapa-mala": {
      const kora = [
        { id: "porto", name: "Porto", lat: 41.1579, lng: -8.6291, colour: "#a8860f" },
        { id: "madrid", name: "Madrid", lat: 40.4168, lng: -3.7038, colour: "#1f7a78" },
        { id: "sevilla", name: "Sevilla", lat: 37.3891, lng: -5.9845, colour: "#b24e2a" },
      ];
      const size = { "mapa-kartica": [350, 250], "mapa-cijela": [390, 844], "mapa-mala": [350, 150] }[screen as "mapa-mala"];
      return (
        <div id="mapa" style={{ width: size[0], margin: "0 -16px" }}>
          <TripMap
            trips={screen === "mapa-mala" ? kora.slice(1, 2) : kora}
            home={valencia}
            height={size[1]}
            expandable={false}
          />
        </div>
      );
    }
    case "karta-putovanja":
      return <TripsScreen student={me} mine={myPlan} home={valencia} initialView="map" planItems={sevillaPlan} />;
    case "putovanje":
      return <TripScreen student={me} mine={myPlan} tripCategories={tripCategories} tripId="sevilla" planItems={sevillaPlan} home={valencia} placeSuggestions={[]} />;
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
          prefill={{ name: item.name, note: item.note ?? undefined, url: item.url ?? undefined, categoryId: food?.id }}
        />
      );
    }
    case "plan-putovanja":
      return <TripScreen student={me} mine={myPlan} tripCategories={tripCategories} tripId="sevilla" planItems={sevillaPlan} prikaz="plan" home={valencia} placeSuggestions={[]} />;
    case "plan-premjesteno":
      return <TripScreen student={me} mine={myPlan} tripCategories={tripCategories} tripId="sevilla" planItems={sevillaPlan} prikaz="plan" premjesteno="p7:4,p8:5" home={valencia} placeSuggestions={[]} />;
    case "uredi-putovanje":
      return <TripEditScreen student={me} mine={myPlan} tripId="sevilla" home={valencia} />;
    case "putovanje-bez-datuma":
      return <TripScreen student={me} mine={myPlan} tripCategories={tripCategories} tripId="lisabon" planItems={[]} home={valencia} placeSuggestions={[]} />;
    case "uredi-bez-datuma":
      return <TripEditScreen student={me} mine={myPlan} tripId="lisabon" home={valencia} />;
    case "trosak": {
      const details = costDetails(myPlan.plan, me.id, "c1")!;
      return (
        <>
          <Topbar student={me} back={BACK_COSTS} action={{ href: "/trosak/c1/uredi", label: t.costView.edit }} />
          <div className="title-row">
            <h1 className="title page-title">{details.cost.name}</h1>
            <Link href="/trosak/c1/uredi" className="desk-only title-edit">
              {t.costView.edit}
            </Link>
          </div>
          <CostScreen
            details={details}
            students={myPlan.stay.students}
            categories={[...stayCategories, ...tripCategories]}
            viewerId={me.id}
            plan={myPlan.plan}
            back="/troskovi"
          />
        </>
      );
    }
    case "putovanje-solo":
      return <TripScreen student={me} mine={withoutPlace(myPlan, "madrid")} tripCategories={tripCategories} tripId="madrid"
          planItems={[]}
          home={valencia}
          placeSuggestions={[{ name: "Madrid", country: "Španjolska", lat: 40.4168, lng: -3.7038 }]}
        />;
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
        <TripInk colour={tripColour(liveTrips(myPlan.plan), sevilla.id)}>
          <Topbar student={me} back={{ href: "/putovanje/sevilla", label: sevilla.name }} strip={tripColour(liveTrips(myPlan.plan), sevilla.id)} />
          <h1 className="title page-title">{t.costForm.tripTitle(sevilla.name)}</h1>
          <CostForm stay={stayForForm} categories={tripCategories} students={myPlan.stay.students} viewerId={me.id} trip={sevilla} />
        </TripInk>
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
    case "putovanje-s-karte":
      return (
        <>
          <Topbar student={me} back={BACK_TRIPS} />
          <h1 className="title page-title">{t.trip.newTitle}</h1>
          <Fresh>
            <TripForm
              action={createTrip}
              stay={myPlan.stay}
              viewerId={me.id}
              lang={me.language}
              submitLabel={t.trip.create}
              place={screen === "putovanje-s-karte" ? { name: "Granada", lat: 37.1773, lng: -3.5986 } : undefined}
              otherTrips={otherTrips(myPlan.plan.trips ?? [])}
            />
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

// The preview plan with one Trip that has no place yet, so it asks.
function withoutPlace<T extends { plan: { trips?: { id: string; place?: unknown }[] } }>(mine: T, tripId: string): T {
  return { ...mine, plan: { ...mine.plan, trips: mine.plan.trips?.map((trip) => (trip.id === tripId ? { ...trip, place: null } : trip)) } };
}
