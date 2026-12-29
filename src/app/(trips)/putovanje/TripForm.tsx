import { dictionary } from "@/i18n/dictionary";
import type { ErasmusStay } from "@/lib/stays";
import type { Language, Trip } from "@/plan";
import { DateRangeField, type OtherTrip } from "./DateRangeField";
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
  place,
  item,
  otherTrips,
}: {
  action: (form: FormData) => Promise<void>;
  stay: ErasmusStay;
  trip?: Trip;
  viewerId: string;
  lang: Language;
  submitLabel: string;
  place?: { name: string; lat: number; lng: number }; // picked on the map for a new Trip
  item?: { name: string; lat: number; lng: number }; // a place tapped on the map, for its plan
  otherTrips?: OtherTrip[]; // shown on the calendar, to see the dates don't overlap
}) {
  const t = dictionary(lang).trip;
  const fellows = stay.students.filter((s) => s.id !== viewerId);
  return (
    <form action={action} className={styles.form}>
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
        <input name="name" defaultValue={trip?.name ?? place?.name} placeholder={t.namePlaceholder} required autoComplete="off" />
      </label>
      {place && <p className={styles.placeFrom}>{dictionary(lang).place.fromMap(place.name)}</p>}
      {item && <p className={styles.placeFrom}>{dictionary(lang).spot.intoPlan(item.name)}</p>}
      <DateRangeField
        min={stay.arrivesOn}
        max={stay.departsOn}
        defaultStart={trip?.startsOn ?? undefined}
        defaultEnd={trip?.endsOn ?? undefined}
        defaultLater={!!trip && !trip.startsOn}
        defaultDayCount={trip?.dayCount ?? undefined}
        otherTrips={otherTrips}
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
