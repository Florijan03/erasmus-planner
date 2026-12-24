import "server-only";
import type { StayPlan } from "@/plan";
import type { Student } from "./auth";
import { listCategories, type CategoryWithOwner } from "./categories";
import { listCosts } from "./costs";
import { getMyStay, type ErasmusStay } from "./stays";

export type MyPlan = {
  stay: ErasmusStay;
  plan: StayPlan;
  categories: CategoryWithOwner[];
  categoryName: (id: string) => string;
};

// Everything the plan screens need for the signed-in Student's Erasmus Stay,
// or null when they don't belong to one yet.
export async function loadMyPlan(student: Student): Promise<MyPlan | null> {
  const [stay, categories] = await Promise.all([getMyStay(student.id), listCategories(student.id)]);
  if (!stay) return null;
  const costs = await listCosts(stay.id);
  const names = new Map(categories.map((c) => [c.id, c.name]));
  return {
    stay,
    plan: { arrivesOn: stay.arrivesOn, departsOn: stay.departsOn, costs },
    categories,
    categoryName: (id) => names.get(id) ?? "Ostalo",
  };
}
