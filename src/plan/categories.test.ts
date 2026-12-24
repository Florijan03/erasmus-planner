import { describe, expect, it } from "vitest";
import {
  canDeleteCategory,
  canRenameCategory,
  visibleCategories,
  type Category,
} from "@/plan";

const ME = { id: "me", isAdmin: false };
const FRIEND = { id: "friend", isAdmin: false };
const THIRD = { id: "third", isAdmin: false };
const ADMIN = { id: "admin", isAdmin: true };

function category(name: string, extra: Partial<Category> = {}): Category {
  return { id: name, name, kind: "built-in", ownerId: null, participantIds: [], isProtected: false, ...extra };
}

const housing = category("Stanovanje");
const other = category("Ostalo", { isProtected: true });
const myGym = category("Moja teretana", { kind: "personal", ownerId: ME.id });
const friendsGym = category("Teretana prijatelja", { kind: "personal", ownerId: FRIEND.id });
const flat = category("Stan", { kind: "shared", ownerId: ME.id, participantIds: [FRIEND.id] });
const all = [other, housing, myGym, friendsGym, flat];

const names = (viewerId: string) => visibleCategories(all, viewerId).map((c) => c.name);

describe("which Categories a Student sees", () => {
  it("shows everyone the Built-in Categories", () => {
    expect(names(THIRD.id)).toEqual(["Stanovanje", "Ostalo"]);
  });

  it("shows a Personal Category only to its owner, even when two Students have one with a similar name", () => {
    expect(names(ME.id)).toContain("Moja teretana");
    expect(names(ME.id)).not.toContain("Teretana prijatelja");
    expect(names(FRIEND.id)).toContain("Teretana prijatelja");
    expect(names(FRIEND.id)).not.toContain("Moja teretana");
  });

  it("keeps two Personal Categories with the same name apart", () => {
    const mine = category("Teretana", { id: "a", kind: "personal", ownerId: ME.id });
    const theirs = category("Teretana", { id: "b", kind: "personal", ownerId: FRIEND.id });
    expect(visibleCategories([mine, theirs], ME.id).map((c) => c.id)).toEqual(["a"]);
    expect(visibleCategories([mine, theirs], FRIEND.id).map((c) => c.id)).toEqual(["b"]);
  });

  it("shows a Shared Category to its creator and every chosen Student, and nobody else", () => {
    expect(names(ME.id)).toContain("Stan");
    expect(names(FRIEND.id)).toContain("Stan");
    expect(names(THIRD.id)).not.toContain("Stan");
  });

  it("lists Built-in Categories first, then my own by name, with Ostalo last", () => {
    expect(names(ME.id)).toEqual(["Stanovanje", "Moja teretana", "Stan", "Ostalo"]);
  });
});

describe("who may change a Category", () => {
  it("lets only the creator rename a Personal or Shared Category", () => {
    expect(canRenameCategory(myGym, ME)).toBe(true);
    expect(canRenameCategory(flat, ME)).toBe(true);
    expect(canRenameCategory(flat, FRIEND)).toBe(false);
    expect(canRenameCategory(myGym, ADMIN)).toBe(false);
  });

  it("lets only the Admin rename and delete Built-in Categories", () => {
    expect(canRenameCategory(housing, ADMIN)).toBe(true);
    expect(canDeleteCategory(housing, ADMIN)).toBe(true);
    expect(canRenameCategory(housing, ME)).toBe(false);
    expect(canDeleteCategory(housing, ME)).toBe(false);
  });

  it("never lets anyone delete or rename Ostalo", () => {
    expect(canDeleteCategory(other, ADMIN)).toBe(false);
    expect(canRenameCategory(other, ADMIN)).toBe(false);
  });
});
