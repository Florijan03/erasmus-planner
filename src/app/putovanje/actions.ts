"use server";

import { redirect } from "next/navigation";
import { getCurrentStudent } from "@/lib/auth";
import { getMyStay } from "@/lib/stays";
import { createClient } from "@/lib/supabase/server";
import { checkTripDates } from "@/plan";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function text(form: FormData, name: string) {
  return String(form.get(name) ?? "").trim();
}

// Reads and checks a Trip's name and dates; on a problem, goes back to `page`
// with ?greska=<code>.
async function tripFields(form: FormData, page: string) {
  const student = await getCurrentStudent();
  const stay = await getMyStay(student.id);
  if (!stay) redirect("/");

  const name = text(form, "name");
  const starts_on = text(form, "startsOn");
  const ends_on = text(form, "endsOn");
  if (!name || !DATE.test(starts_on) || !DATE.test(ends_on)) redirect(`${page}?greska=podaci`);
  const problem = checkTripDates(stay, starts_on, ends_on);
  if (problem) redirect(`${page}?greska=${problem}`);
  return { stay, fields: { name, starts_on, ends_on } };
}

// Creates a Trip with its creator and the chosen Students of the stay on it.
export async function createTrip(form: FormData) {
  const { stay, fields } = await tripFields(form, "/putovanje/novo");
  const student = await getCurrentStudent();
  const stayStudents = stay.students.map((s) => s.id);
  const participantIds = [student.id, ...form.getAll("participantIds").map(String)].filter(
    (id, i, all) => all.indexOf(id) === i && stayStudents.includes(id),
  );

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trips")
    .insert({ ...fields, stay_id: stay.id })
    .select("id")
    .single();
  if (error) redirect("/putovanje/novo?greska=spremanje");

  const { error: participantsError } = await supabase
    .from("trip_participants")
    .insert(participantIds.map((student_id) => ({ trip_id: data.id, student_id })));
  if (participantsError) redirect(`/putovanje/${data.id}?greska=sudionici`);
  redirect(`/putovanje/${data.id}`);
}

export async function updateTrip(form: FormData) {
  const id = text(form, "tripId");
  const page = `/putovanje/${id}`;
  const { fields } = await tripFields(form, page);
  const supabase = await createClient();
  const { data, error } = await supabase.from("trips").update(fields).eq("id", id).select("id");
  if (error || data.length === 0) redirect(`${page}?greska=spremanje`);
  redirect(page);
}

// Deletes a Trip with its Costs; the Bin replaces this in ticket 09.
export async function deleteTrip(form: FormData) {
  await getCurrentStudent();
  const id = text(form, "tripId");
  if (form.get("confirm") !== "on") redirect(`/putovanje/${id}?greska=potvrda`);
  const supabase = await createClient();
  const { data, error } = await supabase.from("trips").delete().eq("id", id).select("id");
  if (error || data.length === 0) redirect(`/putovanje/${id}?greska=spremanje`);
  redirect("/putovanja");
}
