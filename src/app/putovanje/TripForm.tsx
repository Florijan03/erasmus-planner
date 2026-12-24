import type { ErasmusStay } from "@/lib/stays";
import type { Trip } from "@/plan";
import { DateRangeField } from "./DateRangeField";
import styles from "./trip.module.css";

export const TRIP_ERRORS: Record<string, string> = {
  podaci: "Upiši naziv i odaberi datume polaska i povratka.",
  order: "Povratak ne može biti prije polaska.",
  "outside-stay": "Putovanje mora biti unutar Erasmus boravka.",
  potvrda: "Označi potvrdu da želiš obrisati putovanje.",
  sudionici: "Promjena sudionika nije uspjela. Pokušaj ponovno.",
  kopiranje: "Putovanje je kopirano, ali neki troškovi nisu. Dodaj ih ponovno.",
  spremanje: "Spremanje nije uspjelo. Pokušaj ponovno.",
};

// Name and dates of a Trip; the dates are limited to the Erasmus Stay. A new
// Trip also picks who goes (changing that later arrives in ticket 10).
export function TripForm({
  action,
  stay,
  trip,
  viewerId,
  submitLabel,
}: {
  action: (form: FormData) => Promise<void>;
  stay: ErasmusStay;
  trip?: Trip;
  viewerId: string;
  submitLabel: string;
}) {
  const fellows = stay.students.filter((s) => s.id !== viewerId);
  return (
    <form action={action} className={styles.form}>
      {trip && <input type="hidden" name="tripId" value={trip.id} />}
      <label className={styles.field}>
        <span>Naziv</span>
        <input name="name" defaultValue={trip?.name} placeholder="npr. Madrid" required autoComplete="off" />
      </label>
      <DateRangeField
        min={stay.arrivesOn}
        max={stay.departsOn}
        defaultStart={trip?.startsOn}
        defaultEnd={trip?.endsOn}
      />
      {!trip && fellows.length > 0 && (
        <fieldset className={styles.who}>
          <legend>Tko ide (nije obavezno)</legend>
          {fellows.map((f) => (
            <label key={f.id}>
              <input type="checkbox" name="participantIds" value={f.id} />
              <span>{f.name}</span>
            </label>
          ))}
        </fieldset>
      )}
      <p className={styles.hint}>Svi troškovi putovanja ulaze u mjesec polaska.</p>
      <button type="submit" className="btn">
        {submitLabel}
      </button>
    </form>
  );
}
