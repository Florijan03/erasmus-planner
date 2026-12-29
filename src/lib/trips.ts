import "server-only";
import type { Trip } from "@/plan";
import { createClient } from "./supabase/server";

type TripRow = {
  id: string;
  created_by: string;
  name: string;
  starts_on: string | null;
  ends_on: string | null;
  day_count: number | null;
  trip_participants: { student_id: string }[];
  deleted_at: string | null;
  deleted_by: string | null;
  place_name: string | null;
  place_country: string | null;
  place_lat: number | null;
  place_lng: number | null;
  place_skipped: boolean;
};

const TRIP_COLUMNS =
  "id, created_by, name, starts_on, ends_on, day_count, deleted_at, deleted_by, place_name, place_country, place_lat, place_lng, place_skipped, trip_participants(student_id)";

function toTrip(row: TripRow): Trip {
  return {
    id: row.id,
    createdBy: row.created_by,
    name: row.name,
    startsOn: row.starts_on,
    endsOn: row.ends_on,
    dayCount: row.day_count,
    participantIds: row.trip_participants.map((p) => p.student_id),
    deletedAt: row.deleted_at,
    deletedBy: row.deleted_by,
    place:
      row.place_name && row.place_lat !== null && row.place_lng !== null
        ? { name: row.place_name, country: row.place_country, lat: row.place_lat, lng: row.place_lng }
        : null,
    placeSkipped: row.place_skipped,
  };
}

// The Trips of an Erasmus Stay this Student can see (Row Level Security
// decides), including those in the Bin.
export async function listTrips(stayId: string): Promise<Trip[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trips")
    .select(TRIP_COLUMNS)
    .eq("stay_id", stayId)
    .order("starts_on", { nullsFirst: false })
    .returns<TripRow[]>();
  if (error) throw error;
  return data.map(toTrip);
}

export async function getTrip(id: string): Promise<Trip | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trips")
    .select(TRIP_COLUMNS)
    .eq("id", id)
    .returns<TripRow[]>()
    .maybeSingle();
  if (error && error.code !== "22P02") throw error; // 22P02: not a valid id
  return data ? toTrip(data) : null;
}
