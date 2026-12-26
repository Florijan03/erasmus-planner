"use server";

import { redirect, RedirectType } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// Every action ends on its own section of the admin page (?dio=), and a
// problem is shown there via ?greska=<code>.
type Section = "ljudi" | "boravak" | "kategorije";

function back(section: Section): never {
  redirect(section === "ljudi" ? "/admin" : `/admin?dio=${section}`, RedirectType.replace);
}

function fail(code: string, section: Section): never {
  redirect(`/admin?${section === "ljudi" ? "" : `dio=${section}&`}greska=${code}`, RedirectType.replace);
}

function text(form: FormData, name: string) {
  return String(form.get(name) ?? "").trim();
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function inviteEmail(form: FormData) {
  await requireAdmin();
  const email = text(form, "email").toLowerCase();
  if (!EMAIL.test(email)) fail("email", "ljudi");

  const supabase = await createClient();
  const { error } = await supabase.from("invited_emails").insert({ email });
  if (error) fail(error.code === "23505" ? "vec-pozvan" : "spremanje", "ljudi");
  back("ljudi");
}

export async function removeInvitation(form: FormData) {
  const admin = await requireAdmin();
  const email = text(form, "email");
  if (email === admin.email) fail("sebe", "ljudi");

  const supabase = await createClient();
  const { error } = await supabase.from("invited_emails").delete().eq("email", email);
  if (error) fail("spremanje", "ljudi");
  back("ljudi");
}

function stayFields(form: FormData) {
  const city = text(form, "city");
  const arrives_on = text(form, "arrivesOn");
  const departs_on = text(form, "departsOn");
  if (!city || !DATE.test(arrives_on) || !DATE.test(departs_on)) fail("boravak", "boravak");
  if (departs_on < arrives_on) fail("datumi", "boravak");
  return { city, arrives_on, departs_on };
}

export async function createStay(form: FormData) {
  await requireAdmin();
  const fields = stayFields(form);

  const supabase = await createClient();
  const { error } = await supabase.from("erasmus_stays").insert(fields);
  if (error) fail("spremanje", "boravak");
  back("boravak");
}

export async function updateStay(form: FormData) {
  await requireAdmin();
  const fields = stayFields(form);

  const supabase = await createClient();
  const { error } = await supabase
    .from("erasmus_stays")
    .update(fields)
    .eq("id", text(form, "stayId"));
  if (error) fail("spremanje", "boravak");
  back("boravak");
}

// Deletes an Erasmus Stay with everything planned in it. The form must carry a
// ticked confirmation, since this can't be undone.
export async function deleteStay(form: FormData) {
  await requireAdmin();
  if (form.get("confirm") !== "on") fail("potvrda", "boravak");

  const supabase = await createClient();
  const { error } = await supabase.from("erasmus_stays").delete().eq("id", text(form, "stayId"));
  if (error) fail("spremanje", "boravak");
  back("boravak");
}

export async function addStudentToStay(form: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("stay_students").insert({
    stay_id: text(form, "stayId"),
    student_id: text(form, "studentId"),
  });
  if (error && error.code !== "23505") fail("spremanje", "boravak");
  back("boravak");
}

export async function removeStudentFromStay(form: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("stay_students")
    .delete()
    .eq("stay_id", text(form, "stayId"))
    .eq("student_id", text(form, "studentId"));
  if (error) fail("spremanje", "boravak");
  back("boravak");
}

export async function addBuiltInCategory(form: FormData) {
  await requireAdmin();
  const name = text(form, "name");
  const scope = text(form, "scope") === "trip" ? "trip" : "stay";
  if (!name) fail("kategorija", "kategorije");

  const supabase = await createClient();
  const { error } = await supabase
    .from("categories")
    .insert({ name, scope, kind: "built_in", position: 50 });
  if (error) fail("spremanje", "kategorije");
  back("kategorije");
}

export async function renameBuiltInCategory(form: FormData) {
  await requireAdmin();
  const name = text(form, "name");
  if (!name) fail("kategorija", "kategorije");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .update({ name })
    .eq("id", text(form, "categoryId"))
    .eq("kind", "built_in")
    .select("id");
  if (error || data.length === 0) fail("spremanje", "kategorije");
  back("kategorije");
}

// "Ostalo" is protected by Row Level Security. A Category that still has Costs
// can't be deleted yet; deleting with the Bin arrives in ticket 11.
export async function deleteBuiltInCategory(form: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .delete()
    .eq("id", text(form, "categoryId"))
    .eq("kind", "built_in")
    .select("id");
  if (error?.code === "23503") fail("kategorija-u-upotrebi", "kategorije");
  if (error || data.length === 0) fail("spremanje", "kategorije");
  back("kategorije");
}
