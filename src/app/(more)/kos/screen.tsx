import { BACK_MORE, Topbar } from "@/components/Topbar";
import type { Student } from "@/lib/auth";
import type { CategoryWithOwner } from "@/lib/categories";
import type { MyPlan } from "@/lib/my-plan";
import {
  binContents,
  canPurge,
  formatDate,
  formatMoney,
  restoreCheck,
  type Cost,
  formatTripDates,
} from "@/plan";
import { dictionary } from "@/i18n/dictionary";
import { I18nProvider } from "@/i18n/I18n";
import { purge, restore } from "./actions";
import { ConfirmPurge } from "./ConfirmPurge";
import styles from "./bin.module.css";

// The Bin: what I (or someone I share with) deleted, to restore or delete for good.
export function BinScreen({
  student,
  mine,
  tripCategories,
  greska,
  obavijest,
}: {
  student: Student;
  mine: MyPlan;
  tripCategories: CategoryWithOwner[];
  greska?: string;
  obavijest?: string;
}) {
  const lang = student.language;
  const t = dictionary(lang);
  const b = t.bin;
  const bin = binContents(mine.plan, student);
  const error = greska ? b.errors[greska] : undefined;
  const categoryName = (id: string) =>
    tripCategories.find((c) => c.id === id)?.name ?? mine.categoryName(id);
  const nameOf = (id: string | null | undefined) => {
    if (id === student.id) return t.you;
    return mine.stay.students.find((s) => s.id === id)?.name ?? t.otherStudent;
  };
  const deleted = (item: { deletedAt?: string | null; deletedBy?: string | null }) =>
    b.deleted(nameOf(item.deletedBy), formatDate((item.deletedAt ?? "").slice(0, 10), lang));
  const tripName = (cost: Cost) => mine.plan.trips?.find((t) => t.id === cost.tripId)?.name;
  const empty = bin.trips.length === 0 && bin.categories.length === 0 && bin.costs.length === 0;

  return (
    <I18nProvider lang={lang}>
      <Topbar student={student} back={BACK_MORE} />
      <h1 className="title page-title">{b.title}</h1>
      <p className="page-summary">
        {b.intro}
        {student.isAdmin && b.introAdmin}
      </p>
      {obavijest === "vraceno" && (
        <p className={styles.notice} role="status">
          {b.restored}
        </p>
      )}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {empty && <p className={styles.empty}>{b.empty}</p>}

      {bin.trips.length > 0 && (
        <section className={styles.section}>
          <h2>{b.trips}</h2>
          <ul className={styles.list}>
            {bin.trips.map(({ trip, costs }) => (
              <li key={trip.id} className={styles.item}>
                <div className={styles.what}>
                  <b>{trip.name}</b>
                  <small>
                    {formatTripDates(trip, lang) ?? t.trip.noDatesTitle} · {b.costCount(costs.length)}
                  </small>
                  <small>{deleted(trip)}</small>
                </div>
                <div className={styles.actions}>
                  <form action={restore}>
                    <input type="hidden" name="kind" value="trip" />
                    <input type="hidden" name="id" value={trip.id} />
                    <button type="submit" className={styles.restore}>
                      {b.restore}
                    </button>
                  </form>
                  {canPurge({ trip }, student.id) && <ConfirmPurge action={purge} kind="trip" id={trip.id} />}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {bin.categories.length > 0 && (
        <section className={styles.section}>
          <h2>{b.categories}</h2>
          <ul className={styles.list}>
            {bin.categories.map(({ category, costs }) => (
              <li key={category.id} className={styles.item}>
                <div className={styles.what}>
                  <b>{category.name}</b>
                  <small>
                    {category.kind === "shared" ? b.shared : b.personal} · {b.costCount(costs.length)}
                  </small>
                  <small>{deleted(category)}</small>
                </div>
                <div className={styles.actions}>
                  <form action={restore}>
                    <input type="hidden" name="kind" value="category" />
                    <input type="hidden" name="id" value={category.id} />
                    <button type="submit" className={styles.restore}>
                      {b.restore}
                    </button>
                  </form>
                  {canPurge({ category }, student.id) && (
                    <ConfirmPurge action={purge} kind="category" id={category.id} />
                  )}
                </div>
              </li>
            ))}
          </ul>
          <p className={styles.note}>
            {b.purgeCategoryNote}
          </p>
        </section>
      )}

      {bin.costs.length > 0 && (
        <section className={styles.section}>
          <h2>{b.costs}</h2>
          <ul className={styles.list}>
            {bin.costs.map((cost) => {
              const check = restoreCheck(mine.plan, student, { cost });
              return (
                <li key={cost.id} className={styles.item}>
                  <div className={styles.what}>
                    <b>
                      {cost.name} <span className="num">{formatMoney(cost.amount, lang)}</span>
                    </b>
                    <small>
                      {categoryName(cost.categoryId)}
                      {cost.tripId && b.onTrip(tripName(cost) ?? "")}
                      {cost.sharing === "shared" && b.sharedCost}
                    </small>
                    <small>{deleted(cost)}</small>
                  </div>
                  <div className={styles.actions}>
                    {check.ok ? (
                      <form action={restore}>
                        <input type="hidden" name="kind" value="cost" />
                        <input type="hidden" name="id" value={cost.id} />
                        <button type="submit" className={styles.restore}>
                          {b.restore}
                        </button>
                      </form>
                    ) : check.reason === "trip-in-bin" ? (
                      <form action={restore} className={styles.tripFirst}>
                        <span>{b.tripInBin}</span>
                        <input type="hidden" name="kind" value="trip" />
                        <input type="hidden" name="id" value={check.tripId} />
                        <button type="submit" className={styles.restore}>
                          {b.restoreTrip}
                        </button>
                      </form>
                    ) : check.reason === "category-in-bin" ? (
                      <form action={restore} className={styles.tripFirst}>
                        <span>{b.categoryInBin}</span>
                        <input type="hidden" name="kind" value="category" />
                        <input type="hidden" name="id" value={check.categoryId} />
                        <button type="submit" className={styles.restore}>
                          {b.restoreCategory}
                        </button>
                      </form>
                    ) : null}
                    {canPurge({ cost }, student.id) && <ConfirmPurge action={purge} kind="cost" id={cost.id} />}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </I18nProvider>
  );
}
