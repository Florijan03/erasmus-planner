import "server-only";
import { visibleCategories, type Category } from "@/plan";
import { createClient } from "./supabase/server";

export type CategoryWithOwner = Category & { ownerEmail: string | null };

type CategoryRow = {
  id: string;
  name: string;
  kind: "built_in" | "personal" | "shared";
  owner_id: string | null;
  is_protected: boolean;
  owner: { email: string } | null;
  category_participants: { student_id: string }[];
};

// The Categories this Student can see and put Costs in (Row Level Security
// decides which), in the Plan module's order: the Erasmus Stay ones, or the
// Built-in starting set for Trips.
export async function listCategories(
  viewerId: string,
  scope: "stay" | "trip" = "stay",
): Promise<CategoryWithOwner[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select(
      "id, name, kind, owner_id, is_protected, owner:students!categories_owner_id_fkey(email), category_participants(student_id)",
    )
    .eq("scope", scope)
    .order("position")
    .order("name")
    .returns<CategoryRow[]>();
  if (error) throw error;

  const categories = data.map(
    (row): CategoryWithOwner => ({
      id: row.id,
      name: row.name,
      kind: row.kind === "built_in" ? "built-in" : row.kind,
      ownerId: row.owner_id,
      participantIds: row.category_participants.map((p) => p.student_id),
      isProtected: row.is_protected,
      ownerEmail: row.owner?.email ?? null,
    }),
  );
  return visibleCategories(categories, viewerId) as CategoryWithOwner[];
}

export type BuiltInCategory = {
  id: string;
  name: string;
  scope: "stay" | "trip";
  isProtected: boolean;
};

// Admin page: the Built-in Categories of both starting sets.
export async function listBuiltInCategories(): Promise<BuiltInCategory[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, scope, is_protected")
    .eq("kind", "built_in")
    .order("position")
    .order("name");
  if (error) throw error;
  return data.map((row) => ({
    id: row.id,
    name: row.name,
    scope: row.scope,
    isProtected: row.is_protected,
  }));
}
