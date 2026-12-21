import "server-only";
import type { StayPlan } from "@/plan";
import type { Student } from "./auth";
import { listCosts, listStayCategories, type Category } from "./costs";
import { getMyStay, type ErasmusStay } from "./stays";

export type MyPlan = {
  stay: ErasmusStay;
  plan: StayPlan;
  categories: Category[];
  categoryName: (id: string) => string;
};

// Everything the plan screens need for the signed-in Student's Erasmus Stay,
// or null when they don't belong to one yet.
export async function loadMyPlan(student: Student): Promise<MyPlan | null> {
  const stay = await getMyStay(student.id);
  if (!stay) return null;
  const [costs, categories] = await Promise.all([listCosts(stay.id), listStayCategories()]);
  const names = new Map(categories.map((c) => [c.id, c.name]));
  return {
    stay,
    plan: { arrivesOn: stay.arrivesOn, departsOn: stay.departsOn, costs },
    categories,
    categoryName: (id) => names.get(id) ?? "Ostalo",
  };
}
