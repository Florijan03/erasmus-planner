"use server";

import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { getCurrentStudent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// Every action ends on the Categories page; a problem is shown via ?greska=<code>.
function fail(code: string): never {
  redirect(`/kategorije?greska=${code}`, RedirectType.replace);
}

function text(form: FormData, name: string) {
  return String(form.get(name) ?? "").trim();
}

function participants(form: FormData) {
  return form.getAll("participantIds").map(String).filter(Boolean);
}

// A Category shared with nobody is Personal; with chosen Students it is Shared.
export async function createCategory(form: FormData) {
  const student = await getCurrentStudent();
  const name = text(form, "name");
  if (!name) fail("naziv");
  const shareWith = participants(form);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .insert({ name, kind: shareWith.length ? "shared" : "personal", owner_id: student.id })
    .select("id")
    .single();
  if (error) fail("spremanje");

  if (shareWith.length) {
    const { error: shareError } = await supabase
      .from("category_participants")
      .insert(shareWith.map((student_id) => ({ category_id: data.id, student_id })));
    if (shareError) fail("dijeljenje");
  }
  redirect("/kategorije", RedirectType.replace);
}

// The same from a Cost's form ("+ nova"), which stays open: the new
// Category is made for whoever carries the Cost (shared with the others, if
// any), and the form chooses it. Nothing to redirect to.
export async function createCategoryHere(name: string, shareWith: string[]): Promise<{ id?: string; error?: string }> {
  const student = await getCurrentStudent();
  const named = name.trim();
  if (!named) return { error: "naziv" };
  const others = [...new Set(shareWith)].filter((id) => id && id !== student.id);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .insert({ name: named, kind: others.length ? "shared" : "personal", owner_id: student.id })
    .select("id")
    .single();
  if (error) return { error: "spremanje" };
  if (others.length) {
    const { error: shareError } = await supabase
      .from("category_participants")
      .insert(others.map((student_id) => ({ category_id: data.id, student_id })));
    if (shareError) return { error: "dijeljenje" };
  }
  revalidatePath("/", "layout");
  return { id: data.id };
}

export async function renameCategory(form: FormData) {
  await getCurrentStudent();
  const name = text(form, "name");
  if (!name) fail("naziv");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .update({ name })
    .eq("id", text(form, "categoryId"))
    .select("id");
  if (error || data.length === 0) fail("spremanje");
  redirect("/kategorije", RedirectType.replace);
}

// Sends the Student's own Category and every Cost in it to the Bin.
export async function deleteCategory(form: FormData) {
  await getCurrentStudent();
  const supabase = await createClient();
  const id = text(form, "categoryId");
  const { error } = await supabase.rpc("bin_category", { category: id });
  if (error) fail("brisanje");
  redirect(`/kategorije?obavijest=u-kosu&id=${encodeURIComponent(id)}`, RedirectType.replace);
}

// Sets exactly which Students a Category is shared with. Shared with nobody,
// it becomes Personal; shared with someone, it becomes Shared.
export async function updateSharing(form: FormData) {
  await getCurrentStudent();
  const categoryId = text(form, "categoryId");
  const wanted = participants(form);

  const supabase = await createClient();
  const { data: current, error } = await supabase
    .from("category_participants")
    .select("student_id")
    .eq("category_id", categoryId);
  if (error) fail("spremanje");

  const have = current.map((p) => p.student_id);
  const added = wanted.filter((id) => !have.includes(id));
  const removed = have.filter((id) => !wanted.includes(id));

  if (added.length) {
    const { error: addError } = await supabase
      .from("category_participants")
      .insert(added.map((student_id) => ({ category_id: categoryId, student_id })));
    if (addError) fail("dijeljenje");
  }
  if (removed.length) {
    const { error: removeError } = await supabase
      .from("category_participants")
      .delete()
      .eq("category_id", categoryId)
      .in("student_id", removed);
    if (removeError) fail("dijeljenje");
  }

  const { data: updated, error: kindError } = await supabase
    .from("categories")
    .update({ kind: wanted.length ? "shared" : "personal" })
    .eq("id", categoryId)
    .select("id");
  if (kindError || updated.length === 0) fail("spremanje");
  redirect("/kategorije", RedirectType.replace);
}
