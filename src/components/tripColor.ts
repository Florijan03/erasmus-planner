import type { CSSProperties } from "react";
import { isDated } from "@/plan";

// Every Trip has a colour of its own, in the order the Trips start, so the
// same Trip looks the same in the calendar, its list and the timeline.
const COLOURS = 20;

// Trips without dates come last.
export function tripColours(trips: { id: string; startsOn: string | null }[]): Map<string, CSSProperties> {
  const key = (trip: { startsOn: string | null }) => trip.startsOn ?? "~";
  const ordered = [...trips].sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
  return new Map(
    ordered.map((trip, i) => {
      const n = (i % COLOURS) + 1;
      return [trip.id, { "--trip": `var(--trip-${n})`, "--on-trip": "#fff" } as CSSProperties];
    }),
  );
}

// A Trip's colour as a CSS value, e.g. for its marker on the map.
export function tripColour(trips: { id: string; startsOn: string | null }[], id: string): string {
  const style = tripColours(trips).get(id) as Record<string, string> | undefined;
  return style?.["--trip"] ?? "var(--tile)";
}

// The Student's live Trips with their colours, for a Trip Cost under +.
export function tripsToPick(
  trips: { id: string; name: string; startsOn: string | null; endsOn: string | null; deletedAt?: string | null }[],
) {
  const live = trips.filter((trip) => !trip.deletedAt);
  return live.map((trip) => ({ id: trip.id, name: trip.name, startsOn: trip.startsOn, endsOn: trip.endsOn, colour: tripColour(live, trip.id) }));
}

// The other Trips with dates and their colours, for the calendar when
// picking a Trip's dates (without the Trip being edited).
export function otherTrips(
  trips: { id: string; name: string; startsOn: string | null; endsOn: string | null; deletedAt?: string | null }[],
  exceptId?: string,
) {
  const live = trips.filter((trip) => !trip.deletedAt);
  return live
    .filter(isDated)
    .filter((trip) => trip.id !== exceptId)
    .map((trip) => ({ id: trip.id, name: trip.name, startsOn: trip.startsOn, endsOn: trip.endsOn, colour: tripColour(live, trip.id) }));
}
