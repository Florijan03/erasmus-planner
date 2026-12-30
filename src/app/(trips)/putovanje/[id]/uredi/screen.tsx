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
import { ConfirmButton } from "@/components/ConfirmButton";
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

  // What a change of who goes will do, said before it is done.
  const tripCosts = mine.plan.costs.filter((c) => c.tripId === trip.id && !c.deletedAt);
  const custom = tripCosts.filter((c) => c.sharing === "shared" && c.split && c.split.mode !== "equal");
  const resplit = t.trip.changeResplits + (custom.length ? t.trip.changeResets(custom.map((c) => c.name).join(", ")) : "");
  const binned = (id: string) => {
    const n = tripCosts.filter((c) => c.sharing === "personal" && c.createdBy === id).length;
    return n ? t.trip.changeBins(n) : "";
  };

  const x = (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
  // Who goes, as one chip each: ✕ takes someone off (the creator) or leaves
  // (anyone else), after saying what it does; "+ Dodaj osobu" opens who can
  // still come (the creator). Each its own form, so beside the Trip's form.
  const people = (
    <section className={styles.people} aria-label={t.trip.whoGoes}>
      <span className={styles.peopleLabel}>{t.trip.whoGoes}</span>
      <ul>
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
                <ConfirmButton label={`${t.trip.remove} ${nameOf(id)}`} note={resplit + binned(id)} className={styles.chipX}>
                  {x}
                </ConfirmButton>
              </form>
            )}
            {!isCreator && id === student.id && (
              <form action={changeParticipants}>
                <input type="hidden" name="tripId" value={trip.id} />
                <input type="hidden" name="change" value="leave" />
                <ConfirmButton label={t.trip.leave} note={resplit + binned(id)} className={styles.chipX}>
                  {x}
                </ConfirmButton>
              </form>
            )}
          </li>
        ))}
        {isCreator && notOnTrip.length > 0 && (
          <li className={styles.addPerson}>
            <details>
              <summary>{t.trip.addPerson}</summary>
              <form action={changeParticipants} className={styles.addPeople}>
                <input type="hidden" name="tripId" value={trip.id} />
                <input type="hidden" name="change" value="add" />
                {notOnTrip.map((s) => (
                  <label key={s.id}>
                    <input type="checkbox" name="studentId" value={s.id} />
                    <span>{s.name}</span>
                  </label>
                ))}
                <ConfirmButton label={t.trip.addPeople} note={resplit} />
              </form>
            </details>
          </li>
        )}
      </ul>
    </section>
  );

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
          placeRow={
            <PlaceRow
              tripId={trip.id}
              tripName={trip.name}
              label={trip.place ? placeLabel(trip.place) : null}
              home={home}
              colour={colour}
            />
          }
          people={people}
        />
      </Fresh>


      {/* Copying and the Bin apart from the form, under "Ostalo". */}
      <section className={styles.other}>
        <h2>{t.trip.other}</h2>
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
      </section>



      </TripInk>
    </I18nProvider>
  );
}
