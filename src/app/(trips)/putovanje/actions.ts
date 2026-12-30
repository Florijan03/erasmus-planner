"use server";

import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { getCurrentStudent } from "@/lib/auth";
import { getMyStay } from "@/lib/stays";
import { getTrip } from "@/lib/trips";
import { createClient } from "@/lib/supabase/server";
import { listCosts } from "@/lib/costs";
import { countryAt } from "@/lib/geocode";
import { checkTripDates, MAX_PLAN_DAYS, tripCostsToCopy, tripDayCount, type Language } from "@/plan";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function text(form: FormData, name: string) {
  return String(form.get(name) ?? "").trim();
}

// What the Trip form shows after sending: the problem, as a key of
// t.trip.errors. The form keeps what was typed.
export type TripFormState = { error?: string };

// Reads and checks a Trip's name and dates (none with "Datume određujem
// kasnije", then how many days it is planned for); on a problem, its code.
async function tripFields(form: FormData) {
  const student = await getCurrentStudent();
  const stay = await getMyStay(student.id);
  if (!stay) redirect("/", RedirectType.replace);

  const name = text(form, "name");
  if (!name) return { problem: "naziv" };
  if (form.get("datesLater") === "on") {
    const days = Math.round(Number(text(form, "dayCount")));
    const day_count = Number.isFinite(days) ? Math.min(MAX_PLAN_DAYS, Math.max(1, days)) : 1;
    return { stay, fields: { name, starts_on: null, ends_on: null, day_count } };
  }
  const starts_on = text(form, "startsOn");
  const ends_on = text(form, "endsOn");
  if (!DATE.test(starts_on) || !DATE.test(ends_on)) return { problem: "datumi" };
  const problem = checkTripDates(stay, starts_on, ends_on);
  if (problem) return { problem };
  return { stay, fields: { name, starts_on, ends_on, day_count: null } };
}

// The plan items a Trip's new days leave without a day (the database does
// that, see 0027_plan_days), as "id:day" for the notice on its plan.
async function itemsLeftOut(
  tripId: string,
  days: { starts_on: string | null; ends_on: string | null; day_count: number | null },
): Promise<string> {
  const count = tripDayCount({ startsOn: days.starts_on, endsOn: days.ends_on, dayCount: days.day_count });
  const supabase = await createClient();
  const { data } = await supabase.from("trip_plan_items").select("id, day").eq("trip_id", tripId).gt("day", count);
  return (data ?? []).slice(0, 20).map((item) => `${item.id}:${item.day}`).join(",");
}

// Back on a Trip's plan with the items that were left without a day, if any.
function withLeftOut(path: string, leftOut: string): string {
  return leftOut ? `${path}${path.includes("?") ? "&" : "?"}prikaz=plan&premjesteno=${leftOut}` : path;
}

// A place picked on the map for a new Trip (?mjesto=…), carried by the form;
// its country is looked up when missing.
async function pickedPlace(form: FormData, lang: Language) {
  const name = text(form, "placeName");
  const lat = Number(text(form, "placeLat"));
  const lng = Number(text(form, "placeLng"));
  if (!name || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return {};
  const country = text(form, "placeCountry") || (await countryAt(lat, lng, lang));
  return { place_name: name.slice(0, 200), place_country: country, place_lat: lat, place_lng: lng };
}

// Creates a Trip with its creator and the chosen Students of the stay on it.
export async function createTrip(_: TripFormState, form: FormData): Promise<TripFormState> {
  const checked = await tripFields(form);
  if ("problem" in checked) return { error: checked.problem };
  const { stay, fields } = checked;
  const student = await getCurrentStudent();
  const place = await pickedPlace(form, student.language);
  const stayStudents = stay.students.map((s) => s.id);
  const participantIds = [student.id, ...form.getAll("participantIds").map(String)].filter(
    (id, i, all) => all.indexOf(id) === i && stayStudents.includes(id),
  );

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trips")
    .insert({ ...fields, ...place, stay_id: stay.id })
    .select("id")
    .single();
  if (error) return { error: "spremanje" };

  const { error: participantsError } = await supabase
    .from("trip_participants")
    .insert(participantIds.map((student_id) => ({ trip_id: data.id, student_id })));
  if (participantsError) redirect(`/putovanje/${data.id}?greska=sudionici`, RedirectType.replace);

  // A place tapped on the map of every Trip goes into the new Trip's plan.
  const itemName = text(form, "itemName").slice(0, 200);
  const itemLat = Number(text(form, "itemLat"));
  const itemLng = Number(text(form, "itemLng"));
  const withItem = itemName && Number.isFinite(itemLat) && Number.isFinite(itemLng) && Math.abs(itemLat) <= 90 && Math.abs(itemLng) <= 180;
  if (withItem) {
    await supabase
      .from("trip_plan_items")
      .insert({ trip_id: data.id, kind: "visit", name: itemName, place_lat: itemLat, place_lng: itemLng });
  }
  revalidatePath("/", "layout"); // the Trips beside it on a computer (see Panes)
  redirect(withItem ? `/putovanje/${data.id}?prikaz=plan` : `/putovanje/${data.id}`, RedirectType.replace);
}

// Edited on the Trip's edit screen; saved, back to the Trip (?gotovo steps
// back over the edit screen, see ArrivedAfterSaving).
export async function updateTrip(_: TripFormState, form: FormData): Promise<TripFormState> {
  const id = text(form, "tripId");
  const checked = await tripFields(form);
  if ("problem" in checked) return { error: checked.problem };
  const { fields } = checked;
  // A new name may be a new place: the Trip asks where it goes again.
  const before = await getTrip(id);
  const renamed = before && before.name !== fields.name;
  const leftOut = await itemsLeftOut(id, fields);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trips")
    .update(
      renamed
        ? { ...fields, place_name: null, place_country: null, place_lat: null, place_lng: null, place_skipped: false }
        : fields,
    )
    .eq("id", id)
    .select("id");
  if (error || data.length === 0) return { error: "spremanje" };
  revalidatePath("/", "layout"); // the Trips beside it on a computer (see Panes)
  redirect(withLeftOut(`/putovanje/${id}?gotovo`, leftOut), RedirectType.replace);
}

// Sends a Trip and its Costs to the Bin. Only its creator may.
export async function deleteTrip(form: FormData) {
  await getCurrentStudent();
  const id = text(form, "tripId");
  const supabase = await createClient();
  const { error } = await supabase.rpc("bin_trip", { trip: id });
  if (error) redirect(`/putovanje/${id}/uredi?greska=spremanje`, RedirectType.replace);
  revalidatePath("/", "layout"); // the Trips beside it on a computer (see Panes)
  redirect("/putovanja?gotovo", RedirectType.replace);
}

// Adds Students to a Trip, removes one, or takes the current Student off it.
// The database function applies the Plan module's rules and re-splits Costs.
export async function changeParticipants(form: FormData) {
  const student = await getCurrentStudent();
  const id = text(form, "tripId");
  const trip = await getTrip(id);
  if (!trip) redirect("/putovanja", RedirectType.replace);

  const change = text(form, "change");
  const who = form.getAll("studentId").map(String);
  const next =
    change === "add"
      ? [...trip.participantIds, ...who]
      : trip.participantIds.filter((p) => !who.includes(p) && !(change === "leave" && p === student.id));

  const supabase = await createClient();
  const { data: reset, error } = await supabase.rpc("change_trip_participants", {
    trip: id,
    participants: next,
  });
  // Who goes is changed on the edit screen, which stays open.
  if (error) redirect(`/putovanje/${id}/uredi?greska=sudionici`, RedirectType.replace);
  revalidatePath("/", "layout"); // the Trips beside it on a computer (see Panes)
  if (change === "leave") redirect("/putovanja?gotovo", RedirectType.replace);
  redirect(reset ? `/putovanje/${id}/uredi?obavijest=${reset}` : `/putovanje/${id}/uredi`, RedirectType.replace);
}

// Copies a Trip as a starting point for a new one (Sevilla → Granada): the
// same dates and people, with its Shared and Per-person Costs and the
// Student's own. The copy opens ready to be renamed and given new dates.
export async function copyTrip(form: FormData) {
  const student = await getCurrentStudent();
  const id = text(form, "tripId");
  const [trip, stay] = await Promise.all([getTrip(id), getMyStay(student.id)]);
  if (!trip || !stay) redirect(`/putovanje/${id}/uredi?greska=spremanje`, RedirectType.replace);

  const supabase = await createClient();
  const { data: copy, error } = await supabase
    .from("trips")
    .insert({
      stay_id: stay.id,
      name: `${trip.name} (kopija)`,
      starts_on: trip.startsOn,
      ends_on: trip.endsOn,
      day_count: trip.dayCount ?? null,
    })
    .select("id")
    .single();
  if (error) redirect(`/putovanje/${id}/uredi?greska=spremanje`, RedirectType.replace);

  const people = [student.id, ...trip.participantIds.filter((p) => p !== student.id)];
  const { error: peopleError } = await supabase
    .from("trip_participants")
    .insert(people.map((student_id) => ({ trip_id: copy.id, student_id })));
  if (peopleError) redirect(`/putovanje/${copy.id}?greska=sudionici`, RedirectType.replace);

  const costs = tripCostsToCopy({ ...stay, trips: [trip], costs: await listCosts(stay.id) }, trip.id, student.id);
  const copies = costs.map((cost) => ({ cost, id: crypto.randomUUID() }));
  if (copies.length) {
    const { error: costsError } = await supabase.from("costs").insert(
      copies.map(({ cost, id: newId }) => ({
        id: newId,
        stay_id: stay.id,
        trip_id: copy.id,
        name: cost.named === false ? null : cost.name,
        amount_cents: cost.amount,
        category_id: cost.categoryId,
        note: cost.note ?? null,
        recurrence: "one_off",
        sharing: cost.sharing === "per-person" ? "per_person" : cost.sharing,
        split_mode: cost.split?.mode ?? null,
        is_private: cost.isPrivate ?? false,
      })),
    );
    if (costsError) redirect(`/putovanje/${copy.id}?greska=kopiranje`, RedirectType.replace);

    const shares = copies.flatMap(({ cost, id: newId }) =>
      (cost.split?.shares ?? []).map((s) => ({ cost_id: newId, student_id: s.studentId, value: s.value })),
    );
    if (shares.length) {
      const { error: sharesError } = await supabase.from("cost_shares").insert(shares);
      if (sharesError) redirect(`/putovanje/${copy.id}?greska=kopiranje`, RedirectType.replace);
    }
  }
  revalidatePath("/", "layout"); // the Trips beside it on a computer (see Panes)
  redirect(`/putovanje/${copy.id}?obavijest=kopija`, RedirectType.replace);
}

export type DatesState = { error?: string };

// "Odredi datume" on a Trip without dates: only its dates change, and its days
// get them; back on the Trip, which now counts in its month (on its plan when
// some items lost their day).
export async function setTripDates(_: DatesState, form: FormData): Promise<DatesState> {
  const student = await getCurrentStudent();
  const stay = await getMyStay(student.id);
  if (!stay) return { error: "spremanje" };
  const id = text(form, "tripId");
  const starts_on = text(form, "startsOn");
  const ends_on = text(form, "endsOn");
  if (!DATE.test(starts_on) || !DATE.test(ends_on)) return { error: "podaci" };
  const problem = checkTripDates(stay, starts_on, ends_on);
  if (problem) return { error: problem };
  const leftOut = await itemsLeftOut(id, { starts_on, ends_on, day_count: null });
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trips")
    .update({ starts_on, ends_on, day_count: null })
    .eq("id", id)
    .select("id");
  if (error || data.length === 0) return { error: "spremanje" };
  revalidatePath("/", "layout"); // the Trips beside it on a computer (see Panes)
  redirect(withLeftOut(`/putovanje/${id}`, leftOut), RedirectType.replace);
}
