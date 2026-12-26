import Link from "next/link";
import { AddSheet } from "@/components/AddSheet";
import { CostSheetProvider } from "@/components/CostSheet";
import { Orange } from "@/components/Orange";
import { Topbar } from "@/components/Topbar";
import { MonthExplorer } from "@/components/MonthExplorer";
import type { Student } from "@/lib/auth";
import type { MyPlan } from "@/lib/my-plan";
import { I18nProvider } from "@/i18n/I18n";
import { dictionary } from "@/i18n/dictionary";
import { formatDate, formatWholeEuros, liveTrips, overview } from "@/plan";

// The overview: the stay's total in a big orange, the months as a row of
// oranges, and the chosen month's Costs below.
export function OverviewScreen({ student, mine }: { student: Student; mine: MyPlan | null }) {
  const lang = student.language;
  const t = dictionary(lang);
  if (!mine) {
    return (
      <I18nProvider lang={lang}>
        <NoStay student={student} />
      </I18nProvider>
    );
  }

  const { stay, categories } = mine;
  const plan = overview(mine.plan, student.id);
  // Flagged Costs are fixed where they are listed: Trip Costs on their Trip.
  const outsideOnTripsOnly = plan.costs.every(
    (line) => !plan.outsideStay.includes(line.cost.id) || line.cost.tripId,
  );

  return (
    <I18nProvider lang={lang}>
      <Topbar student={student} />

      <div className="hero overview-hero">
        <div className="hero-text">
          <h1 className="title">{stay.city}</h1>
          <p>
            {formatDate(stay.arrivesOn, lang)} – {formatDate(stay.departsOn, lang)}
            <br />
            {t.overview.months(plan.months.length)}
          </p>
          <div className="stay-summary">
            <div>
              <small>{t.overview.averageLabel}</small>
              <b className="num">{formatWholeEuros(plan.averagePerMonth, lang)}</b>
            </div>
            <Link href="/putovanja">
              <small>{t.menu.trips}</small>
              <b>{t.overview.tripsLink(liveTrips(mine.plan).length)} ›</b>
            </Link>
          </div>
        </div>
        <div className="fruit">
          <Orange size={150} leaf />
          <div className="fruit-label">
            <small>{t.overview.youNeed}</small>
            <b className="num">{formatWholeEuros(plan.total, lang)}</b>
          </div>
        </div>
      </div>

      {plan.outsideStay.length > 0 && (
        <Link href={outsideOnTripsOnly ? "/putovanja" : "/troskovi"} className="outside-notice">
          {t.overview.outside(plan.outsideStay.length)}
        </Link>
      )}

      <CostSheetProvider plan={mine.plan} viewerId={student.id} students={mine.stay.students} editQuery="?od=pregled">
        <MonthExplorer
          plan={mine.plan}
          viewerId={student.id}
          months={plan.months}
          categoryNames={Object.fromEntries(categories.map((c) => [c.id, c.name]))}
        />
      </CostSheetProvider>

      <AddSheet trips={liveTrips(mine.plan).map(({ id, name }) => ({ id, name }))} />
    </I18nProvider>
  );
}

function NoStay({ student }: { student: Student }) {
  const lang = student.language;
  const t = dictionary(lang);
  const [before, link, after] = t.overview.noStayAdmin;
  return (
    <>
      <Topbar student={student} />
      <div className="hero">
        <div className="hero-text">
          <h1 className="title">{t.overview.yourPlan}</h1>
        </div>
        <div className="fruit">
          <Orange size={150} leaf />
          <div className="fruit-label">
            <small>{t.overview.youNeed}</small>
            <b className="num">{formatWholeEuros(0, lang)}</b>
          </div>
        </div>
      </div>
      <section className="empty">
        <h2>{t.overview.noStay}</h2>
        <p>
          {student.isAdmin ? (
            <>
              {before}
              <Link href="/admin">{link}</Link>
              {after}
            </>
          ) : (
            t.overview.noStayStudent
          )}
        </p>
      </section>
    </>
  );
}
