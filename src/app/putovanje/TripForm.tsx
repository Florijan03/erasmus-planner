import type { ErasmusStay } from "@/lib/stays";
import type { Trip } from "@/plan";
import styles from "./trip.module.css";

export const TRIP_ERRORS: Record<string, string> = {
  podaci: "Upiši naziv, datum polaska i datum povratka.",
  order: "Povratak ne može biti prije polaska.",
  "outside-stay": "Putovanje mora biti unutar Erasmus boravka.",
  potvrda: "Označi potvrdu da želiš obrisati putovanje.",
  spremanje: "Spremanje nije uspjelo. Pokušaj ponovno.",
};

// Name and dates of a Trip; the dates are limited to the Erasmus Stay.
export function TripForm({
  action,
  stay,
  trip,
  submitLabel,
}: {
  action: (form: FormData) => Promise<void>;
  stay: ErasmusStay;
  trip?: Trip;
  submitLabel: string;
}) {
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
      <p className={styles.hint}>Svi troškovi putovanja ulaze u mjesec polaska.</p>
      <button type="submit" className="btn">
        {submitLabel}
      </button>
    </form>
  );
}
