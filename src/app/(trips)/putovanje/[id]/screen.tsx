import Link from "next/link";
import { CostButton, CostSheetProvider } from "@/components/CostSheet";
import { PaidItem, PaymentsProvider } from "@/components/Payments";
import { TripInk } from "@/components/TripInk";
import { TripPaid } from "@/components/TripPaid";
import { BACK_TRIPS, Topbar } from "@/components/Topbar";
import type { Student } from "@/lib/auth";
import type { CategoryWithOwner } from "@/lib/categories";
import type { MyPlan } from "@/lib/my-plan";
import {
  formatMoney,
  formatTripDates,
  monthName,
  stayMonths,
  tripDayCount,
  tripDays,
  tripNights,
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
import { NoteIcon } from "@/components/Icons";
import { SetDates } from "./SetDates";
import { otherTrips, tripColour, tripColours } from "@/components/tripColor";

// One Trip: who goes (top, by its name), my part and the whole Trip, its Costs. Editing it is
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
  stavka,
  premjesteno,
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
  stavka?: string; // a plan item to open
  premjesteno?: string; // plan items new dates left without a day ("id:day,…")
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

  const inStay = !!view.month && stayMonths(mine.stay.arrivesOn, mine.stay.departsOn).includes(view.month);
  const dates = formatTripDates(trip, lang);
  const myShare = view.total > 0 ? Math.round((view.myTotal / view.total) * 100) : 0;
  const others = trip.participantIds.filter((id) => id !== student.id);
  const othersName = others.length === 1 ? nameOf(others[0]) : t.trip.othersLabel;

  // My Costs get a circle to tick once the Trip is in the stay (see PaidItem).
  const tickable = (line: CostLine) => line.myAmount > 0 && inStay;

  // Who pays a Cost on this Trip, in a word.
  const whoPays = ({ cost }: CostLine): string => {
    if (cost.sharing === "shared") return t.trip.tagShared;
    if (cost.sharing === "per-person") return t.trip.tagPerPerson;
    if (cost.createdBy !== student.id) return nameOf(cost.createdBy);
    return cost.isPrivate ? t.trip.tagPrivate : t.trip.tagMine;
  };


  const colour = tripColour(liveTrips(mine.plan), trip.id);
  return (
    <I18nProvider lang={lang}>
      <TripInk colour={colour}>
      <PaymentsProvider plan={mine.plan}>
      <CostSheetProvider plan={mine.plan} viewerId={student.id} students={mine.stay.students} categories={tripCategories}>
      <Topbar
        student={student}
        back={BACK_TRIPS}
        action={{ href: `/putovanje/${trip.id}/uredi`, label: t.costView.edit }}
        strip={colour}
      />

      {/* The Trip, who goes, and my part against the whole Trip. */}
      {/* On a computer "Uredi" sits on this line, the people just left of it. */}
      <div className={`trip-head ${styles.head}`}>
        <h1 className="title">{trip.name}</h1>
        {/* Who goes: their initials; with a mouse (or the keyboard) a card
            with the name over each. */}
        <span className={styles.avatars}>
          {trip.participantIds.map((id) => {
            const name = id === student.id ? student.name : nameOf(id);
            return (
              <span
                key={id}
                className={id === student.id ? `${styles.avatar} ${styles.me}` : styles.avatar}
                role="img"
                aria-label={id === trip.createdBy ? `${name}, ${t.trip.createdIt}` : name}
                tabIndex={0}
              >
                {name[0]?.toUpperCase()}
                <span className={styles.nameCard} aria-hidden>
                  <b>
                    {name}
                    {id === student.id && <small> ({t.you})</small>}
                  </b>
                  {id === trip.createdBy && <small>{t.trip.createdIt}</small>}
                </span>
              </span>
            );
          })}
        </span>
        <Link href={`/putovanje/${trip.id}/uredi`} className={`desk-only ${styles.headEdit}`}>
          {t.costView.edit}
        </Link>
      </div>
      {dates === null ? (
        // No dates yet: its Costs count nowhere until they are set.
        <SetDates
          tripId={trip.id}
          min={mine.stay.arrivesOn}
          max={mine.stay.departsOn}
          otherTrips={otherTrips(mine.plan.trips ?? [], trip.id)}
          dayCount={tripDayCount(trip)}
          items={planItems}
        />
      ) : (
        <p className={styles.when}>
          {inStay
            ? t.trip.nightsLine(dates, t.dates.nights(tripNights(trip)!), monthName(view.month!, lang))
            : dates}
          {!inStay && <span className="outside-tag"> · {t.trip.outsideStay}</span>}
        </p>
      )}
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

      <div className={styles.split} style={tripColours(liveTrips(mine.plan)).get(trip.id)}>
        <div className={styles.two}>
          <div>
            <b className="num">{formatMoney(view.myTotal, lang)}</b>
            <small>{shared ? t.trip.yourPart : t.trip.tripTotal}</small>
          </div>
          {shared && (
            <div className={styles.right}>
              <b className={`num ${styles.whole}`}>{formatMoney(view.total, lang)}</b>
              <small>{t.trip.wholeTripShort}</small>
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

      {/* Troškovi · Plan. */}
      <TripTabs
        initial={prikaz === "plan" || stavka ? "plan" : "costs"}
        initialOpen={stavka}
        leftOut={premjesteno}
        days={tripDays(trip)}
        where={{ near: trip.place ? { lat: trip.place.lat, lng: trip.place.lng } : null, home, colour }}
        items={planItems}
        costIds={view.categories.flatMap((c) => c.costs.map((line) => line.cost.id))}
        tripId={trip.id}
        students={mine.stay.students}
        costs={
          <>
          {/* One flat list; a tag says who pays each Cost. */}
          <section className={styles.section}>
            {/* On a computer "Dodaj trošak putovanja" is on the line of what is paid. */}
            <div className={styles.paidRow}>
              <div>{inStay && view.categories.length > 0 && <TripPaid plan={mine.plan} viewerId={student.id} tripId={trip.id} />}</div>
              <Link href={`/trosak/novi?putovanje=${trip.id}`} className={`btn desk-only ${styles.addButton}`}>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                  <path d="M12 5v14M5 12h14" />
                </svg>
                {t.trip.addCost}
              </Link>
            </div>
            {dates === null && <p className={styles.hint}>{t.trip.noDatesCosts}</p>}
            {view.categories.length === 0 ? (
              <p className={styles.hint}>
                <span className="phone-only">{t.trip.empty}</span>
                <span className="desk-only">{t.trip.emptyDesk}</span>
              </p>
            ) : (
              <>
              <ul className={styles.list}>
                {view.categories.flatMap((category) =>
                  category.costs.map((line) => {
                    const body = (
                      <>
                        <span>
                          {/* With a circle to tick, a note shows before the name; else in the circle. */}
                          {line.cost.note && tickable(line) && <NoteIcon size={14} className={styles.noteIcon} />}
                          {line.cost.name}
                          {line.cost.note && <span className="sr-only"> · {t.costView.hasNote}</span>}
                          {line.cost.url && <span className="sr-only"> · {t.costView.hasLink}</span>}
                          <small>
                            {whoPays(line)} · {names.get(category.categoryId) ?? t.other}
                          </small>
                        </span>
                        <span className={line.myAmount ? "num" : `num ${styles.notMine}`}>
                          {formatMoney(line.myAmount, lang)}
                        </span>
                      </>
                    );
                    // My Costs get the paid circle; it counts once the Trip is in the stay.
                    return (
                      <PaidItem
                        key={line.cost.id}
                        cost={line.cost}
                        month={inStay ? view.month : null}
                        mine={line.myAmount > 0}
                        mark={line.cost.note && <NoteIcon size={18} />}
                        plan={mine.plan}
                        paidClassName={styles.paid}
                      >
                        <CostButton costId={line.cost.id} month={view.month ?? undefined}>{body}</CostButton>
                      </PaidItem>
                    );
                  }),
                )}
              </ul>
              </>
            )}
          </section>

          </>
        }
      />
    </CostSheetProvider>
      </PaymentsProvider>
      </TripInk>
    </I18nProvider>
  );
}
