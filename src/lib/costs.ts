import "server-only";
import type { Cost } from "@/plan";
import { createClient } from "./supabase/server";

export type Category = { id: string; name: string };

type CostRow = {
  id: string;
  created_by: string;
  name: string;
  amount_cents: number;
  category_id: string;
  note: string | null;
  recurrence: "monthly" | "one_off";
  start_month: string | null;
  end_month: string | null;
  month: string | null;
};

const COST_COLUMNS =
  "id, created_by, name, amount_cents, category_id, note, recurrence, start_month, end_month, month";

function toCost(row: CostRow): Cost {
  return {
    id: row.id,
    createdBy: row.created_by,
    name: row.name,
    amount: row.amount_cents,
    categoryId: row.category_id,
    note: row.note,
    sharing: "personal",
    recurrence:
      row.recurrence === "one_off"
        ? { kind: "one-off", month: row.month! }
        : { kind: "monthly", startMonth: row.start_month, endMonth: row.end_month },
  };
}

// The Categories a Student can put an Erasmus Stay Cost in, "Ostalo" last.
export async function listStayCategories(): Promise<Category[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, name")
    .eq("scope", "stay")
    .order("position")
    .order("name");
  if (error) throw error;
  return data;
}

// Every Cost of the Erasmus Stay this Student may see (Row Level Security decides).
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
