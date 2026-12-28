import "server-only";
import type { Cost } from "@/plan";
import { createClient } from "./supabase/server";

type CostRow = {
  id: string;
  created_by: string;
  name: string | null;
  amount_cents: number;
  category_id: string;
  note: string | null;
  url: string | null;
  recurrence: "monthly" | "one_off";
  start_month: string | null;
  end_month: string | null;
  month: string | null;
  trip_id: string | null;
  sharing: "personal" | "shared" | "per_person";
  is_private: boolean;
  deleted_at: string | null;
  deleted_by: string | null;
  deleted_with: "trip" | "category" | null;
  split_mode: "equal" | "percent" | "amount" | null;
  cost_shares: { student_id: string; value: number | null }[];
};

const COST_COLUMNS =
  "id, created_by, name, amount_cents, category_id, note, url, recurrence, start_month, end_month, month, trip_id, sharing, is_private, deleted_at, deleted_by, deleted_with, split_mode, cost_shares(student_id, value)";

function toCost(row: CostRow): Cost {
  return {
    id: row.id,
    createdBy: row.created_by,
    name: row.name ?? "",
    named: row.name !== null,
    amount: row.amount_cents,
    categoryId: row.category_id,
    note: row.note,
    url: row.url,
    tripId: row.trip_id,
    sharing: row.sharing === "per_person" ? "per-person" : row.sharing,
    isPrivate: row.is_private,
    deletedAt: row.deleted_at,
    deletedBy: row.deleted_by,
    deletedWith: row.deleted_with,
    split:
      row.sharing === "shared" && row.split_mode
        ? {
            mode: row.split_mode,
            shares: row.cost_shares.map((s) => ({ studentId: s.student_id, value: s.value })),
          }
        : null,
    recurrence:
      row.recurrence === "one_off"
        ? { kind: "one-off", month: row.month ?? "" } // a Trip's Cost takes its month from the Trip
        : { kind: "monthly", startMonth: row.start_month, endMonth: row.end_month },
  };
}

// Every Cost of the Erasmus Stay this Student may see (Row Level Security
// decides), including those in the Bin; the Plan module leaves binned ones out.
export async function listCosts(stayId: string): Promise<Cost[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("costs")
    .select(COST_COLUMNS)
    .eq("stay_id", stayId)
    .order("created_at")
    .returns<CostRow[]>();
  if (error) throw error;
  return data.map(toCost);
}

export async function getCost(id: string): Promise<Cost | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("costs")
    .select(COST_COLUMNS)
    .eq("id", id)
    .returns<CostRow[]>()
    .maybeSingle();
  if (error && error.code !== "22P02") throw error; // 22P02: not a valid id
  return data ? toCost(data) : null;
}
