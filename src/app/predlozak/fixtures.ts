// PREVIEW ONLY: made-up data for the design preview at /predlozak, which
// exists only in development. Nothing here touches the database.
import type { Student } from "@/lib/auth";
import type { CategoryWithOwner } from "@/lib/categories";
import type { MyPlan } from "@/lib/my-plan";
import { builtInCategoryName } from "@/i18n/builtInCategories";
import { nameUnnamedCosts, type Cost, type Language, type PlanItem, type Trip } from "@/plan";

export const me: Student = {
  id: "u-ana",
  email: "ana.horvat@gmail.com",
  name: "Ana",
  chosenName: "Ana",
  language: "hr",
  isAdmin: true,
};
const friend = { id: "u-marko", email: "marko.kovac@gmail.com", name: "marko.kovac" };

const stay = {
  id: "stay",
  city: "Valencia",
  place: { name: "Valencia", country: "Španjolska", countryCode: "es", lat: 39.4699, lng: -0.3763 },
  timeZone: "Europe/Madrid",
  arrivesOn: "2026-09-02",
  departsOn: "2027-01-20",
  students: [{ id: me.id, email: me.email, name: me.name }, friend],
};

function builtIn(id: string, name: string, isProtected = false): CategoryWithOwner {
  return { id, name, kind: "built-in", ownerId: null, participantIds: [], isProtected, ownerName: null };
}

export const stayCategories: CategoryWithOwner[] = [
  builtIn("stanovanje", "Stanovanje"),
  builtIn("namirnice", "Namirnice"),
  builtIn("jelo-vani", "Jelo vani"),
  builtIn("prijevoz", "Prijevoz"),
  builtIn("mobitel", "Mobitel i internet"),
  builtIn("izlasci", "Izlasci"),
  builtIn("stan-stvari", "Stvari za stan"),
  builtIn("zdravlje", "Zdravlje i osiguranje"),
  builtIn("studij", "Studij"),
  { id: "teretana", name: "Teretana", kind: "personal", ownerId: me.id, participantIds: [], isProtected: false, ownerName: me.name },
  { id: "stan", name: "Stan", kind: "shared", ownerId: me.id, participantIds: [friend.id], isProtected: false, ownerName: me.name },
  { id: "kuhanje", name: "Zajedničko kuhanje", kind: "shared", ownerId: friend.id, participantIds: [me.id], isProtected: false, ownerName: friend.name },
  builtIn("ostalo", "Ostalo", true),
];

export const tripCategories: CategoryWithOwner[] = [
  builtIn("t-prijevoz", "Prijevoz"),
  builtIn("t-smjestaj", "Smještaj"),
  builtIn("t-hrana", "Hrana"),
  builtIn("t-pice", "Piće"),
  builtIn("t-ulaznice", "Ulaznice i aktivnosti"),
  builtIn("t-ostalo", "Ostalo", true),
];

const trips: Trip[] = [
  { id: "sevilla", createdBy: me.id, name: "Sevilla", startsOn: "2026-11-13", endsOn: "2026-11-15", participantIds: [me.id, friend.id], place: { name: "Sevilla", country: "Španjolska", lat: 37.3891, lng: -5.9845 } },
  { id: "madrid", createdBy: me.id, name: "Madrid", startsOn: "2026-10-30", endsOn: "2026-11-02", participantIds: [me.id], place: { name: "Madrid", country: "Španjolska", lat: 40.4168, lng: -3.7038 } },
  { id: "porto", createdBy: me.id, name: "Porto", startsOn: "2026-12-04", endsOn: "2026-12-07", participantIds: [me.id, friend.id], place: { name: "Porto", country: "Portugal", lat: 41.1579, lng: -8.6291 } },
  { id: "lisabon", createdBy: me.id, name: "Lisabon", startsOn: null, endsOn: null, dayCount: 4, participantIds: [me.id, friend.id], place: { name: "Lisabon", country: "Portugal", lat: 38.7223, lng: -9.1393 } },
  { id: "ibiza", createdBy: me.id, name: "Ibiza", startsOn: "2026-09-18", endsOn: "2026-09-20", participantIds: [me.id], deletedAt: "2026-12-20T10:00:00Z", deletedBy: me.id },
];

const everyMonth = { kind: "monthly", startMonth: null, endMonth: null } as const;
let n = 0;
function cost(name: string, amount: number, categoryId: string, extra: Partial<Cost> = {}): Cost {
  return { id: `c${++n}`, createdBy: me.id, name, amount, categoryId, sharing: "personal", recurrence: everyMonth, ...extra };
}
const tripCost = (tripId: string) => ({ tripId, recurrence: { kind: "one-off", month: "" } as const });
const halves = { mode: "equal" as const, shares: [me.id, friend.id].map((studentId) => ({ studentId, value: null })) };

const costs: Cost[] = [
  cost("Najam stana", 70000, "stanovanje", {
    sharing: "shared",
    split: { mode: "percent", shares: [{ studentId: me.id, value: 6000 }, { studentId: friend.id, value: 4000 }] },
    note: "Uplata do 5. u mjesecu, IBAN stanodavca je u mailu.",
    url: "https://www.idealista.com/inmueble/104829311/",
  }),
  cost("Polog za stan", 70000, "stanovanje", { recurrence: { kind: "one-off", month: "2026-09" } }),
  cost("", 22000, "namirnice", { named: false }),
  cost("Kava i doručak vani", 6000, "jelo-vani"),
  cost("Mjesečna karta za metro", 4000, "prijevoz"),
  cost("Let Zagreb – Valencia", 12000, "prijevoz", { recurrence: { kind: "one-off", month: "2026-09" } }),
  cost("Mobilni paket", 1500, "mobitel"),
  cost("Izlasci petkom", 8000, "izlasci"),
  cost("Posteljina i ručnici", 9000, "stan", { recurrence: { kind: "one-off", month: "2026-09" }, sharing: "shared", split: halves }),
  cost("Teretana", 3500, "teretana", { recurrence: { kind: "monthly", startMonth: "2026-10", endMonth: "2026-12" } }),
  cost("Putno osiguranje", 9500, "zdravlje", { recurrence: { kind: "one-off", month: "2026-09" } }),
  cost("Skripte i knjige", 6000, "studij", { recurrence: { kind: "one-off", month: "2026-10" } }),
  cost("Ljetni tečaj", 25000, "studij", { recurrence: { kind: "one-off", month: "2027-06" } }),
  cost("Apartman u Sevilli", 24000, "t-smjestaj", { ...tripCost("sevilla"), sharing: "shared", split: halves }),
  cost("Vlak do Seville", 5600, "t-prijevoz", { ...tripCost("sevilla"), sharing: "per-person" }),
  cost("Hrana", 3000, "t-hrana", { ...tripCost("sevilla"), sharing: "per-person" }),
  cost("Alcázar", 1500, "t-ulaznice", { ...tripCost("sevilla"), id: "alcazar" }),
  cost("Flamenco", 2500, "t-ulaznice", { ...tripCost("sevilla"), createdBy: friend.id }),
  cost("Brzi vlak", 6000, "t-prijevoz", { ...tripCost("madrid") }),
  cost("Hostel", 9000, "t-smjestaj", { ...tripCost("madrid") }),
  cost("Tapas", 4000, "t-hrana", { ...tripCost("madrid") }),
  cost("Muzej Prado", 1500, "t-ulaznice", { ...tripCost("madrid"), isPrivate: false }),
  cost("Trajekt", 8000, "t-prijevoz", { ...tripCost("ibiza"), deletedAt: "2026-12-20T10:00:00Z", deletedBy: me.id, deletedWith: "trip" }),
  cost("Kino", 900, "izlasci", { deletedAt: "2026-12-21T10:00:00Z", deletedBy: me.id }),
];

const names = new Map([...stayCategories, ...tripCategories].map((c) => [c.id, c.name]));

export const myPlan: MyPlan = {
  stay,
  plan: { arrivesOn: stay.arrivesOn, departsOn: stay.departsOn, trips, categories: stayCategories, costs },
  categories: stayCategories,
  categoryName: (id) => names.get(id) ?? "Ostalo",
};

// The same made-up data for a Student using the app in `lang`, with the
// Built-in Category names as the app would show them.
export function fixturesIn(lang: Language) {
  const translate = (list: CategoryWithOwner[]) =>
    list.map((c) => (c.kind === "built-in" ? { ...c, name: builtInCategoryName(c.name, lang) } : c));
  const stay = translate(stayCategories);
  const trip = translate(tripCategories);
  const translatedNames = new Map([...stay, ...trip].map((c) => [c.id, c.name]));
  return {
    me: { ...me, language: lang },
    myPlan: {
      ...myPlan,
      plan: {
        ...myPlan.plan,
        categories: stay,
        costs: nameUnnamedCosts(myPlan.plan.costs, (id) => translatedNames.get(id) ?? "Ostalo"),
      },
      categories: stay,
      categoryName: (id: string) => translatedNames.get(id) ?? (lang === "en" ? "Other" : "Ostalo"),
    } satisfies MyPlan,
    stayCategories: stay,
    tripCategories: trip,
  };
}

// The Sevilla Trip's plan.
export const sevillaPlan: PlanItem[] = [
  { id: "p1", tripId: "sevilla", createdBy: me.id, kind: "visit", name: "Real Alcázar", note: "Ulaznice kupiti online", url: "https://www.alcazarsevilla.org", status: "booked", costId: "alcazar", place: { lat: 37.3832, lng: -5.9902 }, day: 1 },
  { id: "p2", tripId: "sevilla", createdBy: friend.id, kind: "visit", name: "Plaza de España", note: null, url: null, status: "want", place: { lat: 37.3772, lng: -5.9869 }, day: 2 },
  { id: "p3", tripId: "sevilla", createdBy: me.id, kind: "visit", name: "Setas de Sevilla", note: "Za zalazak sunca", url: null, status: "done", place: { lat: 37.3931, lng: -5.9918 }, day: 2 },
  { id: "p4", tripId: "sevilla", createdBy: friend.id, kind: "eat", name: "Bar El Comercio", note: "Churros ujutro", url: "https://maps.google.com/?q=Bar+El+Comercio", status: "want", day: 2 },
  { id: "p5", tripId: "sevilla", createdBy: me.id, kind: "try", name: "Flamenco u Triani", note: null, url: "https://www.instagram.com/casadelflamenco", status: "want", day: 1 },
  { id: "p6", tripId: "sevilla", createdBy: me.id, kind: "other", name: "Ponijeti punjač za vlak", note: null, url: null, status: "done", day: 3 },
  { id: "p7", tripId: "sevilla", createdBy: me.id, kind: "visit", name: "Casa de Pilatos", note: null, url: null, status: "want", place: { lat: 37.3915, lng: -5.9871 } },
  { id: "p8", tripId: "sevilla", createdBy: friend.id, kind: "eat", name: "Helados Rayas", note: null, url: null, status: "want", place: { lat: 37.3924, lng: -5.9947 } },
];


// Home on the map: the Erasmus Stay's city.
export const valencia = { name: "Valencia", country: "Španjolska", lat: 39.4699, lng: -0.3763 };

// The same plan with some Costs ticked as paid: all of September, part of October.
export const paidPlan: MyPlan = {
  ...myPlan,
  plan: {
    ...myPlan.plan,
    payments: [
      ...["c1", "c3", "c4", "c5", "c7", "c8"].map((costId) => ({ costId, month: "2026-09" })),
      ...["c2", "c6", "c9", "c11", "c19"].map((costId) => ({ costId, month: null })),
      { costId: "c1", month: "2026-10" },
      { costId: "c10", month: "2026-10" },
    ],
  },
};
