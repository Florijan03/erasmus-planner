import "server-only";
import type { Payment } from "@/plan";
import { createClient } from "./supabase/server";

// What the signed-in Student has ticked as paid (Row Level Security: only their own).
export async function listPayments(): Promise<Payment[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cost_payments")
    .select("cost_id, month")
    .returns<{ cost_id: string; month: string | null }[]>();
  if (error) throw error;
  return data.map((row) => ({ costId: row.cost_id, month: row.month }));
}
