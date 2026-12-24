import { displayName } from "@/components/names";
import type { ErasmusStay } from "@/lib/stays";
import type { Trip } from "@/plan";
import styles from "./trip.module.css";

export const TRIP_ERRORS: Record<string, string> = {
  podaci: "Upiši naziv, datum polaska i datum povratka.",
  order: "Povratak ne može biti prije polaska.",
  "outside-stay": "Putovanje mora biti unutar Erasmus boravka.",
  potvrda: "Označi potvrdu da želiš obrisati putovanje.",
  sudionici: "Putovanje je spremljeno, ali sudionici nisu. Pokušaj ponovno.",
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
      <div className={styles.dates}>
        <label className={styles.field}>
          <span>Polazak</span>
          <input
            type="date"
            name="startsOn"
            defaultValue={trip?.startsOn}
            min={stay.arrivesOn}
            max={stay.departsOn}
            required
          />
        </label>
        <label className={styles.field}>
          <span>Povratak</span>
          <input
            type="date"
            name="endsOn"
            defaultValue={trip?.endsOn}
            min={stay.arrivesOn}
            max={stay.departsOn}
            required
          />
        </label>
      </div>
      {!trip && fellows.length > 0 && (
        <fieldset className={styles.who}>
          <legend>Tko ide (nije obavezno)</legend>
          {fellows.map((f) => (
            <label key={f.id}>
              <input type="checkbox" name="participantIds" value={f.id} />
              <span>{displayName(f.email)}</span>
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
