import Link from "next/link";
import { AddSheet } from "@/components/AddSheet";
import { tripsToPick } from "@/components/tripColor";
import { CostSheetProvider } from "@/components/CostSheet";
import { Orange } from "@/components/Orange";
import { Topbar } from "@/components/Topbar";
import { MonthExplorer } from "@/components/MonthExplorer";
import { PaymentsProvider } from "@/components/Payments";
import { MonthsLegend, StayNeed, StayNeedLine, StayPaid } from "@/components/StayFigures";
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

      <PaymentsProvider plan={mine.plan}>
      <div className="overview">
        <section className="overview-stay">
          {/* The stay, then what it comes to: the total in the big orange, the
              average and the Trips beside it. On a computer the months sit to
              the right of it. */}
          {/* With a month open on a phone, the stay shrinks to this one line
              (see MonthExplorer), so the month starts near the top. */}
          <div className="stay-compact">
            <Orange size={38} leaf />
            <div>
              <b>{stay.city}</b>
              <StayNeedLine plan={mine.plan} viewerId={student.id} />
            </div>
            <Link href="/putovanja" className="stay-compact-link">
              {t.overview.tripsLink(liveTrips(mine.plan).length)}{"\u00a0"}›
            </Link>
          </div>
          <h1 className="title city">{stay.city}</h1>
          <p className="sub">
            {formatDate(stay.arrivesOn, lang)} – {formatDate(stay.departsOn, lang)} · {t.overview.months(plan.months.length)}
          </p>
          <div className="stay-hero">
            <div className="fruit">
              <Orange size={178} leaf />
              <div className="fruit-label">
                <StayNeed plan={mine.plan} viewerId={student.id} />
              </div>
            </div>
            <div className="stay-side">
              <div>
                <b className="big num">{formatWholeEuros(plan.averagePerMonth, lang)}</b>
                <span className="meta">{t.overview.perMonth}</span>
              </div>
              <StayPaid plan={mine.plan} viewerId={student.id} />
              <Link href="/putovanja" className="stay-link">
                {t.overview.tripsLink(liveTrips(mine.plan).length)}{"\u00a0"}›
              </Link>
            </div>
          </div>

          {plan.outsideStay.length > 0 && (
            <Link href={outsideOnTripsOnly ? "/putovanja" : "/troskovi"} className="outside-notice">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
                <path d="M12 3.5 21 19.5H3z" />
                <path d="M12 10v4.5M12 17.2v.3" strokeLinecap="round" />
              </svg>
              <span>{t.overview.outside(plan.outsideStay.length)}</span>
            </Link>
          )}
        </section>

        <section className="overview-months">
          <div className="months-head">
            <h2 className="section-title">{t.overview.monthsTitle}</h2>
            <MonthsLegend plan={mine.plan} viewerId={student.id} />
          </div>

          <CostSheetProvider plan={mine.plan} viewerId={student.id} students={mine.stay.students} query="?od=pregled">
            <MonthExplorer
              plan={mine.plan}
              viewerId={student.id}
              categoryNames={Object.fromEntries(categories.map((c) => [c.id, c.name]))}
            />
          </CostSheetProvider>
        </section>
      </div>
      </PaymentsProvider>

      <AddSheet trips={tripsToPick(mine.plan.trips ?? [])} />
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
