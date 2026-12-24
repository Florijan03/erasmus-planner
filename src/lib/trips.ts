import "server-only";
import type { Trip } from "@/plan";
import { createClient } from "./supabase/server";

type TripRow = {
  id: string;
  created_by: string;
  name: string;
  starts_on: string;
  ends_on: string;
  trip_participants: { student_id: string }[];
  deleted_at: string | null;
  deleted_by: string | null;
};

const TRIP_COLUMNS =
  "id, created_by, name, starts_on, ends_on, deleted_at, deleted_by, trip_participants(student_id)";

function toTrip(row: TripRow): Trip {
  return {
    id: row.id,
    createdBy: row.created_by,
    name: row.name,
    startsOn: row.starts_on,
    endsOn: row.ends_on,
    participantIds: row.trip_participants.map((p) => p.student_id),
    deletedAt: row.deleted_at,
    deletedBy: row.deleted_by,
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
    .order("starts_on")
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
