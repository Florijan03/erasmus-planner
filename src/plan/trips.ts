import type { IsoDate } from "./months";

// A journey away from the host city, with its own dates and its own Costs.
export type Trip = {
  id: string;
  createdBy: string;
  name: string;
  startsOn: IsoDate;
  endsOn: IsoDate;
};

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
