import { AddSheet } from "@/components/AddSheet";
import { CostSheetProvider } from "@/components/CostSheet";
import { BACK_HOME, Topbar } from "@/components/Topbar";
import { dictionary } from "@/i18n/dictionary";
import { I18nProvider } from "@/i18n/I18n";
import type { Student } from "@/lib/auth";
import type { MyPlan } from "@/lib/my-plan";
import { formatMoney, liveTrips, overview } from "@/plan";
import { CostsList } from "./CostsList";
import styles from "./costs.module.css";

// My Costs of the Erasmus Stay, grouped by Category, with search and filters.
export function CostsScreen({ student, mine }: { student: Student; mine: MyPlan }) {
  const lang = student.language;
  const t = dictionary(lang);
  // Trip Costs are listed on their Trip, not here.
  const plan = overview({ ...mine.plan, costs: mine.plan.costs.filter((c) => !c.tripId) }, student.id);

  return (
    <I18nProvider lang={lang}>
      <Topbar student={student} back={BACK_HOME} />
      <h1 className="title page-title">{t.costs.title}</h1>
      <p className={styles.summary}>
        {t.costs.summary(plan.costs.length)}
        <b className="num">{formatMoney(plan.total, lang)}</b>
      </p>

      <CostSheetProvider plan={mine.plan} viewerId={student.id} students={mine.stay.students}>
        <CostsList
          lines={plan.costs}
          categories={mine.categories.map((c) => ({ id: c.id, name: c.name }))}
          outsideStay={plan.outsideStay}
        />
      </CostSheetProvider>

      <AddSheet trips={liveTrips(mine.plan).map(({ id, name }) => ({ id, name }))} />
    </I18nProvider>
  );
}
