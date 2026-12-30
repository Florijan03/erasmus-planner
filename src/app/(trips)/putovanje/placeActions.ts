"use server";

import { revalidatePath } from "next/cache";
import { getCurrentStudent } from "@/lib/auth";
import { searchPlaces } from "@/lib/geocode";
import { createClient } from "@/lib/supabase/server";
import { nearFirst, type Place } from "@/plan";

// Places found by name, those within reach of the stay city (`near`) first.
export async function findPlaces(query: string, near: { lat: number; lng: number } | null): Promise<Place[]> {
  const student = await getCurrentStudent();
  const found = await searchPlaces(query.slice(0, 120), student.language);
  const home = near && Number.isFinite(near.lat) && Number.isFinite(near.lng) ? { lat: near.lat, lng: near.lng } : null;
  return nearFirst(found, home);
}

function validPlace(place: Place): boolean {
  return (
    typeof place.name === "string" &&
    place.name.trim().length > 0 &&
    place.name.length <= 200 &&
    Number.isFinite(place.lat) &&
    Number.isFinite(place.lng) &&
    Math.abs(place.lat) <= 90 &&
    Math.abs(place.lng) <= 180
  );
}

// Where a Trip goes, as confirmed or picked by someone on it; null is "no
// place", so the Trip stops asking. Row Level Security: only its Participants.
export async function saveTripPlace(tripId: string, place: Place | null): Promise<boolean> {
  await getCurrentStudent();
  if (place && !validPlace(place)) return false;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trips")
    .update(
      place
        ? {
            place_name: place.name.trim(),
            place_country: place.country?.slice(0, 100) ?? null,
            place_lat: place.lat,
            place_lng: place.lng,
            place_skipped: false,
          }
        : { place_name: null, place_country: null, place_lat: null, place_lng: null, place_skipped: true },
    )
    .eq("id", tripId)
    .select("id");
  revalidatePath(`/putovanje/${tripId}`);
  revalidatePath("/", "layout"); // the map beside it on a computer (see Panes)
  return !error && data.length > 0;
}
