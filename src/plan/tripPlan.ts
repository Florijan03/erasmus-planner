// A Trip's plan: places to visit, where to eat, things to try and anything
// else, each ticked off when done.
export type PlanKind = "visit" | "eat" | "try" | "other";
// "want" is the plain state: nothing to book. To book and booked are for
// tickets and tables; done is ticked off.
export type PlanStatus = "want" | "to_book" | "booked" | "done";

// What the status buttons offer; tapping the chosen one again goes back to "want".
export const BOOKING: PlanStatus[] = ["to_book", "booked"];

export type PlanItem = {
  id: string;
  tripId: string;
  createdBy: string;
  kind: PlanKind;
  name: string;
  note: string | null;
  url: string | null;
  status: PlanStatus;
  costId?: string | null; // the Trip Cost it was turned into
  place?: PlanPlace | null; // where it is on the map, if anyone put it there
  day?: number | null; // its day on the Trip (1 is the first), or none yet
};

export type PlanPlace = { lat: number; lng: number };

export const PLAN_KINDS: PlanKind[] = ["visit", "eat", "try", "other"];

export type PlanGroup = { kind: PlanKind; items: PlanItem[]; done: number; total: number };

// The plan by kind, in a fixed order; within a kind what is done goes last.
export function planGroups(items: PlanItem[]): PlanGroup[] {
  return PLAN_KINDS.map((kind) => {
    const ofKind = items.filter((i) => i.kind === kind);
    return {
      kind,
      items: [...ofKind.filter((i) => i.status !== "done"), ...ofKind.filter((i) => i.status === "done")],
      done: ofKind.filter((i) => i.status === "done").length,
      total: ofKind.length,
    };
  }).filter((g) => g.total > 0);
}

// Ticking an item marks it done; ticking it again makes it wanted again.
export function nextPlanStatus(status: PlanStatus): PlanStatus {
  return status === "done" ? "want" : "done";
}

// A typed link as a web address: https:// is added when missing. Empty is
// null (no link); anything that isn't a web address is undefined (an error).
export function normaliseLink(text: string): string | null | undefined {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(withScheme);
    if ((url.protocol !== "https:" && url.protocol !== "http:") || !url.hostname.includes(".")) return undefined;
    return withScheme;
  } catch {
    return undefined;
  }
}

// A link shown by its site's name, without "www.".
export function linkHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

// The Built-in Trip Category (by its seeded name) a plan item's Cost starts
// in: food in "Hrana", places and things to try in tickets and activities.
const KIND_CATEGORIES: Record<PlanKind, string | null> = {
  visit: "Ulaznice i aktivnosti",
  eat: "Hrana",
  try: "Ulaznice i aktivnosti",
  other: null,
};

export function planKindCategory(kind: PlanKind): string | null {
  return KIND_CATEGORIES[kind];
}
