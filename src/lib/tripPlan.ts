import "server-only";
import type { PlanItem } from "@/plan";
import { createClient } from "./supabase/server";

type PlanRow = {
  id: string;
  trip_id: string;
  created_by: string;
  kind: PlanItem["kind"];
  name: string;
  note: string | null;
  url: string | null;
  status: PlanItem["status"];
  cost_id: string | null;
};

const COLUMNS = "id, trip_id, created_by, kind, name, note, url, status, cost_id";

// A Trip's plan, oldest first (Row Level Security: only its Participants).
export async function listPlanItems(tripId: string): Promise<PlanItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trip_plan_items")
    .select(COLUMNS)
    .eq("trip_id", tripId)
    .order("created_at")
    .returns<PlanRow[]>();
  if (error) throw error;
  return data.map(toItem);
}

export async function getPlanItem(id: string): Promise<PlanItem | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trip_plan_items")
    .select(COLUMNS)
    .eq("id", id)
    .returns<PlanRow[]>()
    .maybeSingle();
  if (error && error.code !== "22P02") throw error; // 22P02: not a valid id
  return data ? toItem(data) : null;
}

function toItem(row: PlanRow): PlanItem {
  return {
    id: row.id,
    tripId: row.trip_id,
    createdBy: row.created_by,
    kind: row.kind,
    name: row.name,
    note: row.note,
    url: row.url,
    status: row.status,
    costId: row.cost_id,
  };
}
