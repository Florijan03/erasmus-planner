import type { CSSProperties } from "react";

// Every Trip has a colour of its own, in the order the Trips start, so the
// same Trip looks the same in the calendar, its list and the timeline.
const COLOURS = 6;

export function tripColours(trips: { id: string; startsOn: string }[]): Map<string, CSSProperties> {
  const ordered = [...trips].sort((a, b) => (a.startsOn < b.startsOn ? -1 : a.startsOn > b.startsOn ? 1 : 0));
  return new Map(
    ordered.map((trip, i) => {
      const n = (i % COLOURS) + 1;
      return [trip.id, { "--trip": `var(--trip-${n})`, "--on-trip": `var(--on-trip-${n})` } as CSSProperties];
    }),
  );
}

// A Trip's colour as a CSS value, e.g. for its marker on the map.
export function tripColour(trips: { id: string; startsOn: string }[], id: string): string {
  const style = tripColours(trips).get(id) as Record<string, string> | undefined;
  return style?.["--trip"] ?? "var(--tile)";
}

// The other Trips with their colours, for the calendar when picking a
// Trip's dates (without the Trip being edited).
export function otherTrips(
  trips: { id: string; name: string; startsOn: string; endsOn: string; deletedAt?: string | null }[],
  exceptId?: string,
) {
  const live = trips.filter((trip) => !trip.deletedAt);
  return live
    .filter((trip) => trip.id !== exceptId)
    .map((trip) => ({ id: trip.id, name: trip.name, startsOn: trip.startsOn, endsOn: trip.endsOn, colour: tripColour(live, trip.id) }));
}
