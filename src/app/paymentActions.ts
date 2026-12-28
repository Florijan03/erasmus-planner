"use server";

import { revalidatePath } from "next/cache";
import { getCurrentStudent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// Ticks the signed-in Student's part of a Cost as paid, or takes the tick
// back: a Monthly Cost for one month, any other Cost once (month null).
// Row Level Security keeps it to their own ticks, on Costs they can see.
export async function setPaid(costId: string, month: string | null, paid: boolean): Promise<boolean> {
  await getCurrentStudent();
  if (month !== null && !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return false;
  const supabase = await createClient();
  let error;
  if (paid) {
    ({ error } = await supabase.from("cost_payments").insert({ cost_id: costId, month }).select("id"));
    if (error?.code === "23505") error = null; // ticked already
  } else {
    const rows = supabase.from("cost_payments").delete().eq("cost_id", costId);
    ({ error } = await (month === null ? rows.is("month", null) : rows.eq("month", month)).select("id"));
  }
  revalidatePath("/", "layout");
  return !error;
}
