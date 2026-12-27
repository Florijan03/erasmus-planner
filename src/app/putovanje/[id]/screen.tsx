import { CostButton, CostSheetProvider } from "@/components/CostSheet";
import { BACK_TRIPS, Topbar } from "@/components/Topbar";
import type { Student } from "@/lib/auth";
import type { CategoryWithOwner } from "@/lib/categories";
import type { MyPlan } from "@/lib/my-plan";
import {
  formatDate,
  formatMoney,
  monthName,
  stayMonths,
  tripView,
  type CostLine,
  type PlanItem,
  liveTrips,
  needsPlace,
  placeLabel,
  type Place,
} from "@/plan";
import { dictionary } from "@/i18n/dictionary";
import { I18nProvider } from "@/i18n/I18n";
import styles from "../trip.module.css";
import { TripTabs } from "./TripTabs";
import { AskForPlace } from "../PlaceQuestion";
import { tripColour } from "@/components/tripColor";

// One Trip: who goes, my part and the whole Trip, its Costs. Editing it is
// behind "Uredi" top right (see uredi/).
export function TripScreen({
  student,
  mine,
  tripCategories,
  tripId,
  planItems,
  home,
  placeSuggestions,
  prikaz,
  obavijest,
}: {
  student: Student;
  mine: MyPlan;
  tripCategories: CategoryWithOwner[];
  tripId: string;
  planItems: PlanItem[];
  home: Place | null;
  placeSuggestions: Place[];
  prikaz?: string;
  obavijest?: string;
}) {
  const lang = student.language;
  const t = dictionary(lang);
  const view = tripView(mine.plan, student.id, tripId);
  const { trip } = view;
  const names = new Map(tripCategories.map((c) => [c.id, c.name]));
  const shared = trip.participantIds.length > 1;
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
      <Topbar student={student} back={BACK_TRIPS} action={{ href: `/putovanje/${trip.id}/uredi`, label: t.costView.edit }} />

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
      {trip.place && (
        <p className={styles.place}>
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z" />
            <circle cx="12" cy="10" r="2.2" />
          </svg>
          {placeLabel(trip.place)}
        </p>
      )}
      {needsPlace(trip) && (
        <AskForPlace
          tripId={trip.id}
          tripName={trip.name}
          suggestions={placeSuggestions}
          home={home}
          colour={tripColour(liveTrips(mine.plan), trip.id)}
        />
      )}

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

      {justCopied && (
        <p className={styles.notice} role="status">
          {t.trip.copied}
        </p>
      )}

      {/* Troškovi · Plan; "Tko ide" belongs with the Costs. */}
      <TripTabs
        initial={prikaz === "plan" ? "plan" : "costs"}
        items={planItems}
        costIds={view.categories.flatMap((c) => c.costs.map((line) => line.cost.id))}
        tripId={trip.id}
        students={mine.stay.students}
        costs={
          <>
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
                          {line.cost.note && <span className="sr-only"> · {t.costView.hasNote}</span>}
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
                      <li key={line.cost.id} className={line.cost.note ? styles.hasNote : undefined}>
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
                </li>
              ))}
            </ul>
          </section>
          </>
        }
      />
    </CostSheetProvider>
    </I18nProvider>
  );
}
