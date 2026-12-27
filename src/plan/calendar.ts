import type { IsoDate, MonthKey } from "./months";

// Calendar dates are handled in UTC so a day never shifts with the time zone.
function toDate(date: IsoDate) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function toIso(date: Date): IsoDate {
  return date.toISOString().slice(0, 10);
}

function plusDays(date: IsoDate, days: number): IsoDate {
  const d = toDate(date);
  d.setUTCDate(d.getUTCDate() + days);
  return toIso(d);
}

export function addMonths(month: MonthKey, n: number): MonthKey {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return toIso(d).slice(0, 7);
}

export type CalendarDay = { date: IsoDate; day: number; inMonth: boolean };

// A Trip's stretch within one week: columns 0 (Monday) to 6 (Sunday), and a
// lane so Trips that overlap are drawn one under the other.
export type TripBar = {
  tripId: string;
  startCol: number;
  endCol: number;
  lane: number;
  startsHere: boolean;
  endsHere: boolean;
};

export type CalendarWeek = { days: CalendarDay[]; bars: TripBar[] };

type Span = { id: string; startsOn: IsoDate; endsOn: IsoDate };

// A month laid out in whole weeks, Monday to Sunday, with the Trips drawn
// across the days they take.
export function calendarMonth(month: MonthKey, trips: Span[]): CalendarWeek[] {
  const first = `${month}-01`;
  const mondayOffset = (toDate(first).getUTCDay() + 6) % 7; // Monday = 0
  let weekStart = plusDays(first, -mondayOffset);
  const next = `${addMonths(month, 1)}-01`;
  const sorted = [...trips].sort((a, b) => (a.startsOn < b.startsOn ? -1 : a.startsOn > b.startsOn ? 1 : 0));

  const weeks: CalendarWeek[] = [];
  while (weekStart < next) {
    const days = Array.from({ length: 7 }, (_, i) => {
      const date = plusDays(weekStart, i);
      return { date, day: Number(date.slice(8)), inMonth: date.startsWith(month) };
    });
    const weekEnd = days[6].date;

    const bars: TripBar[] = [];
    const laneEnds: number[] = []; // last column taken in each lane
    for (const trip of sorted) {
      if (trip.endsOn < weekStart || trip.startsOn > weekEnd) continue;
      const startCol = trip.startsOn < weekStart ? 0 : days.findIndex((d) => d.date === trip.startsOn);
      const endCol = trip.endsOn > weekEnd ? 6 : days.findIndex((d) => d.date === trip.endsOn);
      let lane = laneEnds.findIndex((end) => end < startCol);
      if (lane === -1) lane = laneEnds.length;
      laneEnds[lane] = endCol;
      bars.push({
        tripId: trip.id,
        startCol,
        endCol,
        lane,
        startsHere: trip.startsOn >= weekStart,
        endsHere: trip.endsOn <= weekEnd,
      });
    }

    weeks.push({ days, bars });
    weekStart = plusDays(weekStart, 7);
  }
  return weeks;
}

export type DateRange = { start: IsoDate; end: IsoDate | null };

// Booking-site date picking: the first tap is the start, the second the end.
// A tap before the start, or after a full range, starts over.
export function pickRange(current: DateRange | null, tapped: IsoDate): DateRange {
  if (!current || current.end || tapped < current.start) return { start: tapped, end: null };
  return { start: current.start, end: tapped };
}

// Weekends of a month (counted by their Saturday) that lie within the stay
// and that no Trip touches: room for another Trip.
export function freeWeekends(
  month: MonthKey,
  stay: { arrivesOn: IsoDate; departsOn: IsoDate },
  trips: { startsOn: IsoDate; endsOn: IsoDate }[],
): number {
  let free = 0;
  for (let date = `${month}-01`; date.startsWith(month); date = plusDays(date, 1)) {
    if (toDate(date).getUTCDay() !== 6) continue;
    const sunday = plusDays(date, 1);
    if (date < stay.arrivesOn || sunday > stay.departsOn) continue;
    if (trips.some((t) => t.startsOn <= sunday && t.endsOn >= date)) continue;
    free += 1;
  }
  return free;
}

type Dated = { startsOn: IsoDate; endsOn: IsoDate };

// The Trips that take in a day, their first and last day included.
export function tripsOnDay<T extends Dated>(trips: T[], date: IsoDate): T[] {
  return trips.filter((trip) => trip.startsOn <= date && date <= trip.endsOn);
}

// The Trips a range of dates overlaps: those it shares a night with. Coming
// back the day the next Trip leaves is no overlap.
export function overlappingTrips<T extends Dated>(range: { start: IsoDate; end: IsoDate }, trips: T[]): T[] {
  return trips.filter((trip) => range.start < trip.endsOn && trip.startsOn < range.end);
}
