import { AddSheet } from "@/components/AddSheet";
import { tripsToPick } from "@/components/tripColor";
import { CostSheetProvider } from "@/components/CostSheet";
import { PaymentsProvider } from "@/components/Payments";
import { BACK_TAB_ROOT, Topbar } from "@/components/Topbar";
import { dictionary } from "@/i18n/dictionary";
import { I18nProvider } from "@/i18n/I18n";
import type { Student } from "@/lib/auth";
import type { MyPlan } from "@/lib/my-plan";
import { formatMoney, liveTrips, overview } from "@/plan";
import { CostsList } from "./CostsList";
import styles from "./costs.module.css";

// My Costs of the Erasmus Stay, grouped by Category, with search and filters;
// then each Trip with its Costs. The total is the same as on the overview.
export function CostsScreen({ student, mine }: { student: Student; mine: MyPlan }) {
  const lang = student.language;
  const t = dictionary(lang);
  const plan = overview(mine.plan, student.id);
  const ofTrips = plan.costs.filter((line) => line.cost.tripId).reduce((sum, line) => sum + line.total, 0);
  const leaves = (trip: { startsOn: string | null }) => trip.startsOn ?? "~"; // without dates last
  const trips = [...liveTrips(mine.plan)].sort((a, b) => leaves(a).localeCompare(leaves(b))).map((trip) => ({ id: trip.id, name: trip.name, startsOn: trip.startsOn, endsOn: trip.endsOn }));

  return (
    <I18nProvider lang={lang}>
      <Topbar student={student} back={BACK_TAB_ROOT} />
      <h1 className="title page-title">{t.costs.title}</h1>
      <p className={styles.summary}>
        {t.costs.summary(plan.costs.length)}
        <b className="num">{formatMoney(plan.total, lang)}</b>
        {ofTrips > 0 && <small className={styles.ofTrips}>{t.costs.ofTrips(formatMoney(ofTrips, lang))}</small>}
      </p>

      {/* The sheet of a Monthly Cost ticks this month as paid. */}
      <PaymentsProvider plan={mine.plan}>
        <CostSheetProvider plan={mine.plan} viewerId={student.id} students={mine.stay.students} openBeside>
          <CostsList
            lines={plan.costs}
            categories={mine.categories.map((c) => ({ id: c.id, name: c.name }))}
            trips={trips}
            outsideStay={plan.outsideStay}
          />
        </CostSheetProvider>
      </PaymentsProvider>

      <AddSheet trips={tripsToPick(mine.plan.trips ?? [])} />
    </I18nProvider>
  );
}
