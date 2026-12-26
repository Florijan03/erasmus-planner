"use server";

import { revalidatePath } from "next/cache";
import { getCurrentStudent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { normaliseLink, PLAN_KINDS, type PlanKind, type PlanStatus } from "@/plan";

export type PlanError = "name" | "link" | "save";
export type PlanFormState = { error?: PlanError; saved?: number };

const STATUSES: PlanStatus[] = ["want", "booked", "done"];

function text(form: FormData, name: string) {
  return String(form.get(name) ?? "").trim();
}

// Adds an item to a Trip's plan, or changes it when the form carries an id.
// Row Level Security lets only the Trip's Participants do either.
export async function savePlanItem(_: PlanFormState, form: FormData): Promise<PlanFormState> {
  await getCurrentStudent();
  const id = text(form, "id");
  const tripId = text(form, "tripId");
  const name = text(form, "name");
  if (!name) return { error: "name" };
  const url = normaliseLink(text(form, "url"));
  if (url === undefined) return { error: "link" };
  const asked = text(form, "kind") as PlanKind;
  const fields = { kind: PLAN_KINDS.includes(asked) ? asked : "other", name, note: text(form, "note") || null, url };

  const supabase = await createClient();
  const { data, error } = id
    ? await supabase.from("trip_plan_items").update(fields).eq("id", id).select("id")
    : await supabase.from("trip_plan_items").insert({ ...fields, trip_id: tripId }).select("id");
  if (error || data.length === 0) return { error: "save" };
  revalidatePath(`/putovanje/${tripId}`);
  return { saved: Date.now() };
}

export async function setPlanStatus(id: string, tripId: string, status: PlanStatus): Promise<boolean> {
  await getCurrentStudent();
  if (!STATUSES.includes(status)) return false;
  const supabase = await createClient();
  const { data, error } = await supabase.from("trip_plan_items").update({ status }).eq("id", id).select("id");
  revalidatePath(`/putovanje/${tripId}`);
  return !error && data.length > 0;
}

export async function deletePlanItem(id: string, tripId: string): Promise<boolean> {
  await getCurrentStudent();
  const supabase = await createClient();
  const { data, error } = await supabase.from("trip_plan_items").delete().eq("id", id).select("id");
  revalidatePath(`/putovanje/${tripId}`);
  return !error && data.length > 0;
}
