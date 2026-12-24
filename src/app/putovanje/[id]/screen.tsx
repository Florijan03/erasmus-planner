import Link from "next/link";
import { Orange } from "@/components/Orange";
import { BACK_TRIPS, Topbar } from "@/components/Topbar";
import type { Student } from "@/lib/auth";
import type { CategoryWithOwner } from "@/lib/categories";
import type { MyPlan } from "@/lib/my-plan";
import {
  canDeleteTrip,
  canEditCost,
  formatDate,
  formatMoney,
  formatWholeEuros,
  monthName,
  stayMonths,
  tripView,
  type CostLine,
} from "@/plan";
import { dictionary } from "@/i18n/dictionary";
import { I18nProvider } from "@/i18n/I18n";
import { changeParticipants, copyTrip, deleteTrip, updateTrip } from "../actions";
import { TripForm } from "../TripForm";
import styles from "../trip.module.css";

// One Trip: who goes, my part and the whole Trip, its Costs by Category.
export function TripScreen({
  student,
  mine,
  tripCategories,
  tripId,
  greska,
  obavijest,
}: {
  student: Student;
  mine: MyPlan;
  tripCategories: CategoryWithOwner[];
  tripId: string;
  greska?: string;
  obavijest?: string;
}) {
  const lang = student.language;
  const t = dictionary(lang);
  const view = tripView(mine.plan, student.id, tripId);
  const { trip } = view;
  const names = new Map(tripCategories.map((c) => [c.id, c.name]));
  const error = greska ? t.trip.errors[greska] : undefined;
  const shared = trip.participantIds.length > 1;
  const isCreator = trip.createdBy === student.id;
  const notOnTrip = mine.stay.students.filter((s) => !trip.participantIds.includes(s.id));
  const resetCount = Number(obavijest) || 0;
  const justCopied = obavijest === "kopija";
  const nameOf = (id: string) => {
    if (id === student.id) return t.you;
    return mine.stay.students.find((s) => s.id === id)?.name ?? t.otherStudent;
  };

  // How a Cost on this Trip is paid, in a few words.
  const label = ({ cost }: CostLine) => {
    if (cost.sharing === "shared") return t.trip.labelShared;
    if (cost.sharing === "per-person") return t.trip.labelPerPerson(formatMoney(cost.amount, lang));
    if (cost.createdBy !== student.id) return t.trip.labelTheirs(nameOf(cost.createdBy));
    return cost.isPrivate ? t.trip.labelPrivate : shared ? t.trip.labelMine : null;
  };

  return (
    <I18nProvider lang={lang}>
      <Topbar student={student} back={BACK_TRIPS} />

      <div className="hero">
        <div className="hero-text">
          <h1 className="title">{trip.name}</h1>
          <p>
            {formatDate(trip.startsOn, lang)} – {formatDate(trip.endsOn, lang)}
            <br />
            {stayMonths(mine.stay.arrivesOn, mine.stay.departsOn).includes(view.month) ? (
              t.trips.countsIn(monthName(view.month, lang))
            ) : (
              <span className="outside-tag">{t.trip.outsideStay}</span>
            )}
          </p>
          {shared && (
            <p className={styles.people}>
              {t.trip.going}
              {trip.participantIds.map(nameOf).join(", ")}
              <br />
              {t.trip.wholeTrip}
              <b className="num">{formatMoney(view.total, lang)}</b>
            </p>
          )}
        </div>
        <div className="fruit">
          <Orange size={120} leaf />
          <div className="fruit-label">
            <small>{shared ? t.trip.yourPart : t.trip.trip}</small>
            <b className="num">{formatWholeEuros(view.myTotal, lang)}</b>
          </div>
        </div>
      </div>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      {justCopied && (
        <p className={styles.notice} role="status">
          {t.trip.copied}
        </p>
      )}

      {resetCount > 0 && (
        <p className={styles.notice} role="status">
          {t.trip.reset(resetCount)}
        </p>
      )}

      <section className={styles.section}>
        {view.categories.length === 0 ? (
          <p className={styles.hint}>{t.trip.empty}</p>
        ) : (
          view.categories.map((category) => (
            <div key={category.categoryId} className={styles.category}>
              <div className={styles.row}>
                <span>{names.get(category.categoryId) ?? t.other}</span>
                <b className="num">{formatMoney(category.total, lang)}</b>
              </div>
              <span className={styles.bar}>
                <i style={{ width: `${(category.total / Math.max(1, view.myTotal)) * 100}%` }} />
              </span>
              <ul className={styles.costs}>
                {category.costs.map((line) => {
                  const body = (
                    <>
                      <span>
                        {line.cost.name}
                        {label(line) && <small className={styles.label}>{label(line)}</small>}
                      </span>
                      <span className="num">{formatMoney(line.myAmount, lang)}</span>
                    </>
                  );
                  return (
                    <li key={line.cost.id}>
                      {canEditCost(line.cost, student.id, [trip]) ? (
                        <Link href={`/trosak/${line.cost.id}`}>{body}</Link>
                      ) : (
                        <div className={styles.static}>{body}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </section>

      <section className={styles.who}>
        <h2>{t.trip.whoGoes}</h2>
        <ul className={styles.whoList}>
          {trip.participantIds.map((id) => (
            <li key={id}>
              <span>
                {nameOf(id)}
                {id === trip.createdBy && <small>{t.trip.createdIt}</small>}
              </span>
              {isCreator && id !== trip.createdBy && (
                <form action={changeParticipants}>
                  <input type="hidden" name="tripId" value={trip.id} />
                  <input type="hidden" name="change" value="remove" />
                  <input type="hidden" name="studentId" value={id} />
                  <button type="submit" className={styles.danger}>
                    {t.trip.remove}
                  </button>
                </form>
              )}
              {!isCreator && id === student.id && (
                <form action={changeParticipants}>
                  <input type="hidden" name="tripId" value={trip.id} />
                  <input type="hidden" name="change" value="leave" />
                  <button type="submit" className={styles.danger}>
                    {t.trip.leave}
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
        {isCreator && notOnTrip.length > 0 && (
          <form action={changeParticipants} className={styles.addPeople}>
            <input type="hidden" name="tripId" value={trip.id} />
            <input type="hidden" name="change" value="add" />
            {notOnTrip.map((s) => (
              <label key={s.id}>
                <input type="checkbox" name="studentId" value={s.id} />
                <span>{s.name}</span>
              </label>
            ))}
            <button type="submit" className="btn">
              {t.trip.addPeople}
            </button>
          </form>
        )}
        {(isCreator ? trip.participantIds.length > 1 || notOnTrip.length > 0 : true) && (
          <p className={styles.hint}>
            {t.trip.peopleHint}
          </p>
        )}
      </section>

      <details className={styles.edit} open={justCopied}>
        <summary>{t.trip.edit}</summary>
        <TripForm action={updateTrip} stay={mine.stay} trip={trip} viewerId={student.id} lang={lang} submitLabel={t.save} />
        <form action={copyTrip} className={styles.copyTrip}>
          <input type="hidden" name="tripId" value={trip.id} />
          <button type="submit">{t.trip.copy}</button>
          <span>{t.trip.copyHint}</span>
        </form>
        {canDeleteTrip(trip, student.id) ? (
          <form action={deleteTrip} className={styles.delete}>
            <input type="hidden" name="tripId" value={trip.id} />
            <span className={styles.hint}>
              {t.trip.deleteHint}
            </span>
            <button type="submit" className={styles.danger}>
              {t.trip.delete}
            </button>
          </form>
        ) : (
          <p className={styles.hint}>{t.trip.onlyCreatorDeletes(nameOf(trip.createdBy))}</p>
        )}
      </details>

      <Link href={`/trosak/novi?putovanje=${trip.id}`} className="add-cost" aria-label={t.trip.addCost}>
        +
      </Link>
    </I18nProvider>
  );
}
