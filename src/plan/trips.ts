import type { Language } from "./language";
import { formatDate, type IsoDate } from "./months";
import type { Place } from "./places";

// A journey away from the host city, with its own dates and its own Costs.
export type Trip = {
  id: string;
  createdBy: string;
  name: string;
  startsOn: IsoDate | null; // both empty until the dates are decided
  endsOn: IsoDate | null;
  dayCount?: number | null; // without dates, how many days it is planned for
  participantIds: string[]; // everyone on the Trip, its creator included
  deletedAt?: string | null; // in the Bin since
  deletedBy?: string | null;
  place?: Place | null; // where it goes, for the map
  placeSkipped?: boolean; // a Participant chose "no place"
};

// A Trip with its dates; one without them counts in no month and is on no
// calendar.
export type DatedTrip = Trip & { startsOn: IsoDate; endsOn: IsoDate };

export function isDated<T extends { startsOn: IsoDate | null; endsOn: IsoDate | null }>(
  trip: T,
): trip is T & { startsOn: IsoDate; endsOn: IsoDate } {
  return trip.startsOn !== null && trip.endsOn !== null;
}

type Dates = { startsOn: IsoDate | null; endsOn: IsoDate | null };

// "13. 11. 2026. – 15. 11. 2026.", or null for a Trip without dates.
export function formatTripDates(trip: Dates, lang: Language = "hr"): string | null {
  return isDated(trip) ? `${formatDate(trip.startsOn, lang)} – ${formatDate(trip.endsOn, lang)}` : null;
}

// How many nights a Trip lasts, or null without dates.
export function tripNights(trip: Dates): number | null {
  return isDated(trip) ? Math.round((Date.parse(trip.endsOn) - Date.parse(trip.startsOn)) / 86_400_000) : null;
}

// A Trip whose place hasn't been confirmed or skipped yet: opening it asks.
// The Trips to offer under + for a new Cost, most likely first: the one under
// way today, then the coming ones (soonest first), then the past ones
// (latest first), then those without dates. `today` is a date ("2026-12-30").
export function tripsForNewCost<T extends Dates>(trips: T[], today: IsoDate): T[] {
  const rank = (trip: T) => {
    if (!isDated(trip)) return [3, 0];
    if (trip.startsOn <= today && today <= trip.endsOn) return [0, 0];
    if (trip.startsOn > today) return [1, Date.parse(trip.startsOn)];
    return [2, -Date.parse(trip.endsOn)];
  };
  return [...trips].sort((a, b) => {
    const [ga, ka] = rank(a), [gb, kb] = rank(b);
    return ga - gb || ka - kb;
  });
}

export function needsPlace(trip: Trip): boolean {
  return !trip.place && !trip.placeSkipped;
}

// Any Participant can edit a Trip; only its creator can delete it.
export function canEditTrip(trip: Trip, viewerId: string): boolean {
  return trip.createdBy === viewerId || trip.participantIds.includes(viewerId);
}

export function canDeleteTrip(trip: Trip, viewerId: string): boolean {
  return trip.createdBy === viewerId;
}

export type TripDateProblem = "order" | "outside-stay";

// Why a Trip's dates can't be saved, or null when they can.
export function checkTripDates(
  stay: { arrivesOn: IsoDate; departsOn: IsoDate },
  startsOn: IsoDate,
  endsOn: IsoDate,
): TripDateProblem | null {
  if (endsOn < startsOn) return "order";
  if (startsOn < stay.arrivesOn || endsOn > stay.departsOn) return "outside-stay";
  return null;
}
