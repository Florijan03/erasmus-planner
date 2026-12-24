import "server-only";
import { studentName } from "@/components/names";
import { builtInCategoryName } from "@/i18n/builtInCategories";
import { visibleCategories, type Category, type Language } from "@/plan";
import { createClient } from "./supabase/server";

export type CategoryWithOwner = Category & { ownerName: string | null };

type CategoryRow = {
  id: string;
  name: string;
  kind: "built_in" | "personal" | "shared";
  owner_id: string | null;
  is_protected: boolean;
  deleted_at: string | null;
  deleted_by: string | null;
  owner: { email: string; display_name: string | null } | null;
  category_participants: { student_id: string }[];
};

// Every Category of a scope this Student can see (Row Level Security
// decides), those in the Bin included. Built-in names are in the Student's language.
async function fetchCategories(scope: "stay" | "trip", lang: Language): Promise<CategoryWithOwner[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select(
      "id, name, kind, owner_id, is_protected, deleted_at, deleted_by, owner:students!categories_owner_id_fkey(email, display_name), category_participants(student_id)",
    )
    .eq("scope", scope)
    .order("position")
    .order("name")
    .returns<CategoryRow[]>();
  if (error) throw error;

  return data.map(
    (row): CategoryWithOwner => ({
      id: row.id,
      name: row.kind === "built_in" ? builtInCategoryName(row.name, lang) : row.name,
      kind: row.kind === "built_in" ? "built-in" : row.kind,
      ownerId: row.owner_id,
      participantIds: row.category_participants.map((p) => p.student_id),
      isProtected: row.is_protected,
      ownerName: row.owner ? studentName(row.owner.email, row.owner.display_name) : null,
      deletedAt: row.deleted_at,
      deletedBy: row.deleted_by,
    }),
  );
}

// The Categories this Student can see and put Costs in, in the Plan module's
// order: the Erasmus Stay ones, or the Built-in starting set for Trips.
export async function listCategories(
  viewer: { id: string; language: Language },
  scope: "stay" | "trip" = "stay",
): Promise<CategoryWithOwner[]> {
  return visibleCategories(await fetchCategories(scope, viewer.language), viewer.id) as CategoryWithOwner[];
}

// The Erasmus Stay Categories in the Bin that this Student can see.
export async function listBinnedCategories(lang: Language): Promise<CategoryWithOwner[]> {
  return (await fetchCategories("stay", lang)).filter((c) => c.deletedAt);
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
    .is("deleted_at", null)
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
