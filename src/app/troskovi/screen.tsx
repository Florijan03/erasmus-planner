import Link from "next/link";
import { BACK_HOME, Topbar } from "@/components/Topbar";
import type { Student } from "@/lib/auth";
import type { MyPlan } from "@/lib/my-plan";
import { formatMoney, overview } from "@/plan";
import { CostsList } from "./CostsList";
import styles from "./costs.module.css";

// My Costs of the Erasmus Stay, grouped by Category, with search and filters.
export function CostsScreen({ student, mine }: { student: Student; mine: MyPlan }) {
  // Trip Costs are listed on their Trip, not here.
  const plan = overview({ ...mine.plan, costs: mine.plan.costs.filter((c) => !c.tripId) }, student.id);

  return (
    <>
      <Topbar student={student} back={BACK_HOME} />
      <h1 className="title page-title">Moji troškovi</h1>
      <p className={styles.summary}>
        {plan.costs.length} {plural(plan.costs.length)} · za cijeli boravak{" "}
        <b className="num">{formatMoney(plan.total)}</b>
      </p>

      <CostsList
        lines={plan.costs}
        categories={mine.categories.map((c) => ({ id: c.id, name: c.name }))}
        outsideStay={plan.outsideStay}
      />

      <Link href="/trosak/novi" className="add-cost" aria-label="Dodaj trošak">
        +
      </Link>
    </>
  );
}

function plural(n: number) {
  if (n % 10 === 1 && n % 100 !== 11) return "trošak";
  if (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) return "troška";
  return "troškova";
}
