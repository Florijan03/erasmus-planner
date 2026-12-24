import "server-only";
import type { StayPlan } from "@/plan";
import type { Student } from "./auth";
import { dictionary } from "@/i18n/dictionary";
import { listBinnedCategories, listCategories, type CategoryWithOwner } from "./categories";
import { listCosts } from "./costs";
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
  const [stay, categories, binnedCategories] = await Promise.all([
    getMyStay(student.id),
    listCategories(student),
    listBinnedCategories(student.language),
  ]);
  if (!stay) return null;
  const [costs, trips] = await Promise.all([listCosts(stay.id), listTrips(stay.id)]);
  const names = new Map([...categories, ...binnedCategories].map((c) => [c.id, c.name]));
  return {
    stay,
    plan: {
      arrivesOn: stay.arrivesOn,
      departsOn: stay.departsOn,
      trips,
      categories: [...categories, ...binnedCategories],
      costs,
    },
    categories,
    categoryName: (id) => names.get(id) ?? dictionary(student.language).other,
  };
}
