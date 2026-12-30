"use client";

import { startTransition, useActionState, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { keepOnFailure } from "@/components/keepOnFailure";
import { dictionary } from "@/i18n/dictionary";
import type { ErasmusStay } from "@/lib/stays";
import type { Language, Trip } from "@/plan";
import type { TripFormState } from "./actions";
import { DateRangeField, type OtherTrip } from "./DateRangeField";
import styles from "./trip.module.css";

// Which part of the form a problem belongs to, to show it right there.
const DATE_PROBLEMS = ["datumi", "order", "outside-stay"];

// A Trip's form, the same for a new Trip and an edited one: name, place,
// dates (limited to the Erasmus Stay), who goes, then Spremi at the end. A
// new Trip picks who goes here; an edited one shows its people (`people`,
// with their own forms, so after this form's fields and before its button).
// A missing name or dates is said before sending; any problem shows under its
// field, the form keeps what was typed, and the note goes once it is changed.
export function TripForm({
  action,
  stay,
  trip,
  viewerId,
  lang,
  submitLabel,
  place,
  item,
  otherTrips,
  placeRow,
  people,
}: {
  action: (state: TripFormState, form: FormData) => Promise<TripFormState>;
  stay: ErasmusStay;
  trip?: Trip;
  viewerId: string;
  lang: Language;
  submitLabel: string;
  place?: { name: string; lat: number; lng: number }; // picked on the map for a new Trip
  item?: { name: string; lat: number; lng: number }; // a place tapped on the map, for its plan
  otherTrips?: OtherTrip[]; // shown on the calendar, to see the dates don't overlap
  placeRow?: ReactNode; // an edited Trip's place, with its "Promijeni"
  people?: ReactNode; // an edited Trip's people
}) {
  const formId = useId();
  const t = dictionary(lang).trip;
  const fellows = stay.students.filter((s) => s.id !== viewerId);
  const [state, send, sending] = useActionState(keepOnFailure(action, { error: "spremanje" }), {});
  // A problem found before sending, and the sent answer already dealt with.
  const [found, setFound] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState<TripFormState | null>(null);
  const problem = found ?? (state !== dismissed ? state.error : undefined);
  const nameRef = useRef<HTMLInputElement>(null);

  const clear = () => {
    if (!problem) return;
    setFound(null);
    setDismissed(state);
  };
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const missing = !String(data.get("name") ?? "").trim()
      ? "naziv"
      : data.get("datesLater") !== "on" && !data.get("startsOn")
        ? "datumi"
        : null;
    setFound(missing);
    setDismissed(state);
    if (missing === "naziv") nameRef.current?.focus();
    if (missing) return;
    startTransition(() => send(data));
  };
  const note = (id: string) =>
    problem && (
      <p id={id} className={styles.fieldError} role="alert">
        {t.errors[problem] ?? t.errors.spremanje}
      </p>
    );
  const at = !problem ? null : problem === "naziv" ? "name" : DATE_PROBLEMS.includes(problem) ? "dates" : "form";

  return (
    <>
    <form id={formId} onSubmit={submit} onChange={clear} noValidate className={styles.form}>
      {trip && <input type="hidden" name="tripId" value={trip.id} />}
      {place && (
        <>
          <input type="hidden" name="placeName" value={place.name} />
          <input type="hidden" name="placeLat" value={place.lat} />
          <input type="hidden" name="placeLng" value={place.lng} />
        </>
      )}
      {item && (
        <>
          <input type="hidden" name="itemName" value={item.name} />
          <input type="hidden" name="itemLat" value={item.lat} />
          <input type="hidden" name="itemLng" value={item.lng} />
        </>
      )}
      <label className={styles.field}>
        <span>{t.name}</span>
        <input
          ref={nameRef}
          name="name"
          defaultValue={trip?.name ?? place?.name}
          placeholder={t.namePlaceholder}
          autoComplete="off"
          aria-invalid={at === "name" || undefined}
          aria-describedby={at === "name" ? "trip-name-error" : undefined}
        />
      </label>
      {at === "name" && note("trip-name-error")}
      {place && <p className={styles.placeFrom}>{dictionary(lang).place.fromMap(place.name)}</p>}
      {/* The place row says "Mjesto" itself. */}
      {placeRow}
      {item && <p className={styles.placeFrom}>{dictionary(lang).spot.intoPlan(item.name)}</p>}
      <DateRangeField
        min={stay.arrivesOn}
        max={stay.departsOn}
        defaultStart={trip?.startsOn ?? undefined}
        defaultEnd={trip?.endsOn ?? undefined}
        defaultLater={!!trip && !trip.startsOn}
        defaultDayCount={trip?.dayCount ?? undefined}
        otherTrips={otherTrips}
        onPicked={clear}
      />
      {at === "dates" && note("trip-dates-error")}
      {!trip && fellows.length > 0 && (
        <fieldset className={styles.people}>
          <legend>{t.whoGoesOptional}</legend>
          <div>
            {fellows.map((f) => (
              <label key={f.id}>
                <input type="checkbox" name="participantIds" value={f.id} />
                <span>{f.name}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
    </form>
    {people}
    <div className={styles.formEnd}>
      <p className={styles.hint}>{t.countsInStart}</p>
      {at === "form" && note("trip-form-error")}
      <button type="submit" form={formId} className="btn" disabled={sending}>
        {submitLabel}
      </button>
    </div>
    </>
  );
}
