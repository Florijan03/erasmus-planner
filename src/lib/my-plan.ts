import "server-only";
import { nameUnnamedCosts, type StayPlan } from "@/plan";
import type { Student } from "./auth";
import { dictionary } from "@/i18n/dictionary";
import { listBinnedCategories, listCategories, type CategoryWithOwner } from "./categories";
import { listCosts } from "./costs";
import { listPayments } from "./payments";
import { getMyStay, type ErasmusStay } from "./stays";
import { listTrips } from "./trips";

export type MyPlan = {
  stay: ErasmusStay;
  plan: StayPlan;
  categories: CategoryWithOwner[];
  categoryName: (id: string) => string;
};

// Everything the plan screens need for the signed-in Student's Erasmus Stay,
// or null when they don't belong to one yet.
export async function loadMyPlan(student: Student): Promise<MyPlan | null> {
  const [stay, categories, tripCategories, binnedCategories] = await Promise.all([
    getMyStay(student.id),
    listCategories(student),
    listCategories(student, "trip"),
    listBinnedCategories(student.language),
  ]);
  if (!stay) return null;
  const [costs, trips, payments] = await Promise.all([listCosts(stay.id), listTrips(stay.id), listPayments()]);
  const names = new Map([...categories, ...tripCategories, ...binnedCategories].map((c) => [c.id, c.name]));
  const categoryName = (id: string) => names.get(id) ?? dictionary(student.language).other;
  return {
    stay,
    plan: {
      arrivesOn: stay.arrivesOn,
      departsOn: stay.departsOn,
      trips,
      categories: [...categories, ...binnedCategories],
      costs: nameUnnamedCosts(costs, categoryName),
      payments,
    },
    categories,
    categoryName,
  };
}
