import { dictionary } from "@/i18n/dictionary";
import type { ErasmusStay } from "@/lib/stays";
import type { Language, Trip } from "@/plan";
import { DateRangeField } from "./DateRangeField";
import styles from "./trip.module.css";

// Name and dates of a Trip; the dates are limited to the Erasmus Stay. A new
// Trip also picks who goes (changing that later arrives in ticket 10).
export function TripForm({
  action,
  stay,
  trip,
  viewerId,
  lang,
  submitLabel,
}: {
  action: (form: FormData) => Promise<void>;
  stay: ErasmusStay;
  trip?: Trip;
  viewerId: string;
  lang: Language;
  submitLabel: string;
}) {
  const t = dictionary(lang).trip;
  const fellows = stay.students.filter((s) => s.id !== viewerId);
  return (
    <form action={action} className={styles.form}>
      {trip && <input type="hidden" name="tripId" value={trip.id} />}
      <label className={styles.field}>
        <span>{t.name}</span>
        <input name="name" defaultValue={trip?.name} placeholder={t.namePlaceholder} required autoComplete="off" />
      </label>
      <DateRangeField
        min={stay.arrivesOn}
        max={stay.departsOn}
        defaultStart={trip?.startsOn}
        defaultEnd={trip?.endsOn}
      />
      {!trip && fellows.length > 0 && (
        <fieldset className={styles.who}>
          <legend>{t.whoGoesOptional}</legend>
          {fellows.map((f) => (
            <label key={f.id}>
              <input type="checkbox" name="participantIds" value={f.id} />
              <span>{f.name}</span>
            </label>
          ))}
        </fieldset>
      )}
      <p className={styles.hint}>{t.countsInStart}</p>
      <button type="submit" className="btn">
        {submitLabel}
      </button>
    </form>
  );
}
