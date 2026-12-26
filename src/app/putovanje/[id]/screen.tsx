import Link from "next/link";
import { CostButton, CostSheetProvider, NoteMark } from "@/components/CostSheet";
import { BACK_TRIPS, Topbar } from "@/components/Topbar";
import type { Student } from "@/lib/auth";
import type { CategoryWithOwner } from "@/lib/categories";
import type { MyPlan } from "@/lib/my-plan";
import {
  canDeleteTrip,
  formatDate,
  formatMoney,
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

  const inStay = stayMonths(mine.stay.arrivesOn, mine.stay.departsOn).includes(view.month);
  const nights = Math.round((Date.parse(trip.endsOn) - Date.parse(trip.startsOn)) / 86_400_000);
  const myShare = view.total > 0 ? Math.round((view.myTotal / view.total) * 100) : 0;
  const others = trip.participantIds.filter((id) => id !== student.id);
  const othersName = others.length === 1 ? nameOf(others[0]) : t.trip.othersLabel;

  // Who pays a Cost on this Trip, as a short tag.
  const tag = ({ cost }: CostLine): { text: string; kind: "shared" | "perPerson" | "mine" | "theirs" } => {
    if (cost.sharing === "shared") return { text: t.trip.tagShared, kind: "shared" };
    if (cost.sharing === "per-person") return { text: t.trip.tagPerPerson, kind: "perPerson" };
    if (cost.createdBy !== student.id) return { text: nameOf(cost.createdBy), kind: "theirs" };
    return { text: cost.isPrivate ? t.trip.tagPrivate : t.trip.tagMine, kind: "mine" };
  };


  return (
    <I18nProvider lang={lang}>
      <CostSheetProvider plan={mine.plan} viewerId={student.id} students={mine.stay.students} categories={tripCategories}>
      <Topbar student={student} back={BACK_TRIPS} />

      {/* The Trip, who goes, and my part against the whole Trip. */}
      <div className={styles.head}>
        <h1 className="title">{trip.name}</h1>
        <span className={styles.avatars} aria-label={trip.participantIds.map(nameOf).join(", ")}>
          {trip.participantIds.map((id) => (
            <span key={id} className={id === student.id ? styles.me : undefined}>
              {(id === student.id ? student.name : nameOf(id))[0]?.toUpperCase()}
            </span>
          ))}
        </span>
      </div>
      <p className={styles.when}>
        {inStay
          ? t.trip.nightsLine(
              `${formatDate(trip.startsOn, lang)} – ${formatDate(trip.endsOn, lang)}`,
              t.dates.nights(nights),
              monthName(view.month, lang),
            )
          : `${formatDate(trip.startsOn, lang)} – ${formatDate(trip.endsOn, lang)}`}
        {!inStay && <span className="outside-tag"> · {t.trip.outsideStay}</span>}
      </p>

      <div className={styles.split}>
        <div className={styles.two}>
          <div>
            <small>{shared ? t.trip.yourPartLabel : t.trip.tripTotalLabel}</small>
            <b className="num">{formatMoney(view.myTotal, lang)}</b>
          </div>
          {shared && (
            <div>
              <small>{t.trip.wholeTripLabel}</small>
              <b className={`num ${styles.whole}`}>{formatMoney(view.total, lang)}</b>
            </div>
          )}
        </div>
        {shared && view.total > 0 && (
          <>
            <span className={styles.share} aria-hidden>
              <i style={{ width: `${myShare}%` }} />
            </span>
            <small>{t.trip.shareSplit(myShare, othersName, 100 - myShare)}</small>
          </>
        )}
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

      {/* One flat list; a tag says who pays each Cost. */}
      <section className={styles.section}>
        {view.categories.length === 0 ? (
          <p className={styles.hint}>{t.trip.empty}</p>
        ) : (
          <ul className={styles.list}>
            {view.categories.flatMap((category) =>
              category.costs.map((line) => {
                const body = (
                  <>
                    <span>
                      {line.cost.name}
                      {line.cost.note && <NoteMark />}
                      <small>
                        <span className={`${styles.tag} ${styles[tag(line).kind]}`}>{tag(line).text}</span>
                        {names.get(category.categoryId) ?? t.other}
                      </small>
                    </span>
                    <span className={line.myAmount ? "num" : `num ${styles.notMine}`}>
                      {formatMoney(line.myAmount, lang)}
                    </span>
                  </>
                );
                return (
                  <li key={line.cost.id}>
                    <CostButton costId={line.cost.id}>{body}</CostButton>
                  </li>
                );
              }),
            )}
          </ul>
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
    </CostSheetProvider>
    </I18nProvider>
  );
}
