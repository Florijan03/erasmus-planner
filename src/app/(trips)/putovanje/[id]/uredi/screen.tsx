import { Fresh } from "@/components/Fresh";
import { TripInk } from "@/components/TripInk";
import { Topbar } from "@/components/Topbar";
import { dictionary } from "@/i18n/dictionary";
import { I18nProvider } from "@/i18n/I18n";
import type { Student } from "@/lib/auth";
import type { MyPlan } from "@/lib/my-plan";
import { canDeleteTrip, liveTrips, placeLabel, type Place } from "@/plan";
import { otherTrips, tripColour } from "@/components/tripColor";
import { PlaceRow } from "../../PlaceQuestion";
import { changeParticipants, copyTrip, deleteTrip, updateTrip } from "../../actions";
import { TripForm } from "../../TripForm";
import styles from "../../trip.module.css";

// Editing a Trip, behind "Uredi" on the Trip: its name and dates, who goes,
// copying it and sending it to the Bin.
export function TripEditScreen({
  student,
  mine,
  tripId,
  home,
  greska,
  obavijest,
}: {
  student: Student;
  mine: MyPlan;
  tripId: string;
  home: Place | null;
  greska?: string;
  obavijest?: string;
}) {
  const lang = student.language;
  const t = dictionary(lang);
  const trip = liveTrips(mine.plan).find((tr) => tr.id === tripId)!;
  const error = greska ? t.trip.errors[greska] : undefined;
  const isCreator = trip.createdBy === student.id;
  const notOnTrip = mine.stay.students.filter((s) => !trip.participantIds.includes(s.id));
  const resetCount = Number(obavijest) || 0;
  const nameOf = (id: string) => {
    if (id === student.id) return t.you;
    return mine.stay.students.find((s) => s.id === id)?.name ?? t.otherStudent;
  };

  const colour = tripColour(liveTrips(mine.plan), trip.id);
  return (
    <I18nProvider lang={lang}>
      <TripInk colour={colour}>
      <Topbar
        student={student}
        back={{ href: `/putovanje/${trip.id}`, label: trip.name }}
        strip={colour}
      />
      <h1 className="title page-title">{t.trip.edit}</h1>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      {resetCount > 0 && (
        <p className={styles.notice} role="status">
          {t.trip.reset(resetCount)}
        </p>
      )}

      <Fresh>
        <TripForm
          action={updateTrip}
          stay={mine.stay}
          trip={trip}
          viewerId={student.id}
          lang={lang}
          submitLabel={t.save}
          otherTrips={otherTrips(mine.plan.trips ?? [], trip.id)}
        />
      </Fresh>

      <PlaceRow
        tripId={trip.id}
        tripName={trip.name}
        label={trip.place ? placeLabel(trip.place) : null}
        home={home}
        colour={tripColour(liveTrips(mine.plan), trip.id)}
      />

      <section className={styles.who}>
        <h2>{t.trip.whoGoes}</h2>
        <ul className={styles.whoList}>
          {trip.participantIds.map((id) => (
            <li key={id}>
              <span>
                {nameOf(id)}
                {id === trip.createdBy && <small> · {t.trip.createdIt}</small>}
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



      </TripInk>
    </I18nProvider>
  );
}
