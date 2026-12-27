import type { IsoDate } from "./months";
import type { Place } from "./places";

// A journey away from the host city, with its own dates and its own Costs.
export type Trip = {
  id: string;
  createdBy: string;
  name: string;
  startsOn: IsoDate;
  endsOn: IsoDate;
  participantIds: string[]; // everyone on the Trip, its creator included
  deletedAt?: string | null; // in the Bin since
  deletedBy?: string | null;
  place?: Place | null; // where it goes, for the map
  placeSkipped?: boolean; // a Participant chose "no place"
};

// A Trip whose place hasn't been confirmed or skipped yet: opening it asks.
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
