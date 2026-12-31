"use server";

import { revalidatePath } from "next/cache";
import { getCurrentStudent } from "@/lib/auth";
import { getTrip } from "@/lib/trips";
import { searchNear, searchPlaces, whatIsHere } from "@/lib/geocode";
import { createClient } from "@/lib/supabase/server";
import { distanceKm, normaliseLink, PLAN_KINDS, planDay, tripDayCount, type Place, type PlanKind, type PlanPlace, type PlanStatus, type Spot } from "@/plan";

export type PlanError = "name" | "link" | "save";
export type PlanFormState = { error?: PlanError; saved?: number };

const STATUSES: PlanStatus[] = ["want", "to_book", "booked", "done"];

function text(form: FormData, name: string) {
  return String(form.get(name) ?? "").trim();
}

function validPoint(place: PlanPlace | null): boolean {
  return (
    !place ||
    (Number.isFinite(place.lat) && Number.isFinite(place.lng) && Math.abs(place.lat) <= 90 && Math.abs(place.lng) <= 180)
  );
}

// The point a form carries (placeLat, placeLng), or null without one.
function formPlace(form: FormData): PlanPlace | null {
  const lat = text(form, "placeLat");
  const lng = text(form, "placeLng");
  return lat && lng ? { lat: Number(lat), lng: Number(lng) } : null;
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
  const place = formPlace(form);
  if (!validPoint(place)) return { error: "save" };
  const trip = form.has("day") ? await getTrip(tripId) : null;
  const fields = {
    kind: PLAN_KINDS.includes(asked) ? asked : "other",
    name,
    note: text(form, "note") || null,
    url,
    ...(STATUSES.includes(text(form, "status") as PlanStatus) ? { status: text(form, "status") as PlanStatus } : {}),
    // Editing keeps the place unless the form carries one (see ItemSheet).
    ...(form.has("placeLat") ? { place_lat: place?.lat ?? null, place_lng: place?.lng ?? null } : {}),
    // Its day, or none ("Bez dana").
    ...(trip ? { day: planDay(text(form, "day"), tripDayCount(trip)) } : {}),
  };

  const supabase = await createClient();
  const { data, error } = id
    ? await supabase.from("trip_plan_items").update(fields).eq("id", id).select("id")
    : await supabase.from("trip_plan_items").insert({ ...fields, trip_id: tripId }).select("id");
  if (error || data.length === 0) return { error: "save" };
  revalidatePath(`/putovanje/${tripId}`);
  revalidatePath("/", "layout"); // the map of every Trip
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

// Moves an item to another of the Trip's days, or (null) to none.
export async function setPlanDay(id: string, tripId: string, day: number | null): Promise<boolean> {
  await getCurrentStudent();
  const trip = await getTrip(tripId);
  if (!trip || (day !== null && planDay(day, tripDayCount(trip)) === null)) return false;
  const supabase = await createClient();
  const { data, error } = await supabase.from("trip_plan_items").update({ day }).eq("id", id).select("id");
  revalidatePath(`/putovanje/${tripId}`);
  return !error && data.length > 0;
}

export async function deletePlanItem(id: string, tripId: string): Promise<boolean> {
  await getCurrentStudent();
  const supabase = await createClient();
  const { data, error } = await supabase.from("trip_plan_items").delete().eq("id", id).select("id");
  revalidatePath(`/putovanje/${tripId}`);
  revalidatePath("/", "layout");
  return !error && data.length > 0;
}

// Places near the Trip's place that match a name as it is typed.
export async function findNear(query: string, near: PlanPlace): Promise<Spot[]> {
  const student = await getCurrentStudent();
  if (!validPoint(near)) return [];
  return searchNear(query.slice(0, 120), near, student.language);
}

// What is at a point tapped on the map, and the town it is in (where a new
// Trip would go: the town found by its name nearest the point).
export async function lookHere(at: PlanPlace): Promise<{ spots: Spot[]; town: Place | null }> {
  const student = await getCurrentStudent();
  if (!validPoint(at)) return { spots: [], town: null };
  const { spots, city } = await whatIsHere(at.lat, at.lng, student.language);
  const towns = city ? await searchPlaces(city, student.language, { quick: true }) : [];
  const town = towns.sort((a, b) => distanceKm(a, at) - distanceKm(b, at))[0];
  return { spots, town: town && distanceKm(town, at) <= 60 ? town : null };
}

// Puts an item on the map, moves it, or (null) takes it off; the item stays.
export async function setPlanPlace(id: string, tripId: string, place: PlanPlace | null): Promise<boolean> {
  await getCurrentStudent();
  if (!validPoint(place)) return false;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trip_plan_items")
    .update({ place_lat: place?.lat ?? null, place_lng: place?.lng ?? null })
    .eq("id", id)
    .select("id");
  revalidatePath(`/putovanje/${tripId}`);
  revalidatePath("/", "layout"); // the map of every Trip
  return !error && data.length > 0;
}

// A new item put straight on the map (a pin by hand, or a place tapped on the
// map of every Trip); its id, so it can be taken back.
export async function addPlanPlace(
  tripId: string,
  item: { name: string; kind: PlanKind; place: PlanPlace; day?: number | null },
): Promise<string | null> {
  await getCurrentStudent();
  const name = item.name.trim().slice(0, 200);
  if (!name || !PLAN_KINDS.includes(item.kind) || !validPoint(item.place)) return null;
  const trip = item.day ? await getTrip(tripId) : null;
  const day = trip ? planDay(item.day, tripDayCount(trip)) : null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trip_plan_items")
    .insert({ trip_id: tripId, kind: item.kind, name, place_lat: item.place.lat, place_lng: item.place.lng, day })
    .select("id");
  revalidatePath(`/putovanje/${tripId}`);
  revalidatePath("/", "layout");
  return error || data.length === 0 ? null : data[0].id;
}
