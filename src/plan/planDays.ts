import type { Language } from "./language";
import type { IsoDate } from "./months";
import type { PlanItem } from "./tripPlan";
import { tripNights } from "./trips";

// A Trip's plan by day. With dates its days follow from them; without, it is
// planned for a number of days ("1. dan, 2. dan…") that get their dates once
// the dates are set. An item is in one day or in none yet ("Bez dana").
export type PlanDay = { day: number; date: IsoDate | null };

export const MAX_PLAN_DAYS = 30;

type Days = { startsOn: IsoDate | null; endsOn: IsoDate | null; dayCount?: number | null };

// How many days a Trip has: 13.–15. 11. is three; without dates, as many as
// planned (one when nobody said).
export function tripDayCount(trip: Days): number {
  const nights = tripNights(trip);
  if (nights !== null) return nights + 1;
  return Math.min(MAX_PLAN_DAYS, Math.max(1, trip.dayCount ?? 1));
}

export function tripDays(trip: Days): PlanDay[] {
  return Array.from({ length: tripDayCount(trip) }, (_, i) => ({
    day: i + 1,
    date: trip.startsOn ? addDays(trip.startsOn, i) : null,
  }));
}

// A day sent by a form or a screen, if it is one of the Trip's days; anything
// else (empty, "none", out of range) is no day.
export function planDay(value: unknown, count: number): number | null {
  const day = Number(value);
  return Number.isInteger(day) && day >= 1 && day <= count ? day : null;
}

// The items that lose their day when the Trip is to have `count` days.
export function itemsOutside<T extends Pick<PlanItem, "day">>(items: T[], count: number): T[] {
  return items.filter((item) => !!item.day && item.day > count);
}

const WEEKDAYS: Record<Language, string[]> = {
  hr: ["ned", "pon", "uto", "sri", "čet", "pet", "sub"],
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
};

const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "pet 13. 11." with dates, "1. dan" without ("Fri 13 Nov", "Day 1").
export function dayLabel(day: PlanDay, lang: Language = "hr"): string {
  if (!day.date) return lang === "en" ? `Day ${day.day}` : `${day.day}. dan`;
  const [y, m, d] = day.date.split("-").map(Number);
  const weekday = WEEKDAYS[lang][new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return lang === "en" ? `${weekday} ${d} ${MONTHS_EN[m - 1]}` : `${weekday} ${d}. ${m}.`;
}

function addDays(date: IsoDate, n: number): IsoDate {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
