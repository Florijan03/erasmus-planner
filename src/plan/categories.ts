export type Category = {
  id: string;
  name: string;
  kind: "built-in" | "personal" | "shared";
  ownerId: string | null; // null for Built-in Categories
  participantIds: string[]; // the other Students a Shared Category is for
  isProtected: boolean; // "Ostalo", the fallback
  deletedAt?: string | null; // in the Bin since
  deletedBy?: string | null;
};

export type Viewer = { id: string; isAdmin: boolean };

export function canSeeCategory(category: Category, viewerId: string): boolean {
  if (category.kind === "built-in") return true;
  return category.ownerId === viewerId || category.participantIds.includes(viewerId);
}

// The Categories a Student can see and put Costs in: Built-in ones first (in
// the given order), then Personal and Shared ones by name, and "Ostalo" last.
export function visibleCategories(categories: Category[], viewerId: string): Category[] {
  const visible = categories.filter((c) => !c.deletedAt && canSeeCategory(c, viewerId));
  const rank = (c: Category) => (c.isProtected ? 2 : c.kind === "built-in" ? 0 : 1);
  return visible
    .map((category, index) => ({ category, index }))
    .sort((a, b) => {
      const byRank = rank(a.category) - rank(b.category);
      if (byRank !== 0) return byRank;
      if (rank(a.category) === 1) return a.category.name.localeCompare(b.category.name, "hr");
      return a.index - b.index;
    })
    .map(({ category }) => category);
}

// Built-in Categories belong to the Admin; Personal and Shared ones to their creator.
function manages(category: Category, viewer: Viewer) {
  if (category.isProtected) return false;
  return category.kind === "built-in" ? viewer.isAdmin : category.ownerId === viewer.id;
}

export function canRenameCategory(category: Category, viewer: Viewer): boolean {
  return manages(category, viewer);
}

export function canDeleteCategory(category: Category, viewer: Viewer): boolean {
  return manages(category, viewer);
}

// Where a Cost lands when it comes back from the Bin: its own Category, or
// "Ostalo" when that Category was deleted for good.
export function restoredCategoryId(cost: { categoryId: string }, categories: Category[]): string {
  if (categories.some((c) => c.id === cost.categoryId)) return cost.categoryId;
  return categories.find((c) => c.isProtected)?.id ?? cost.categoryId;
}
