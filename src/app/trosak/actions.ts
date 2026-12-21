"use server";

import { redirect } from "next/navigation";
import { getCurrentStudent } from "@/lib/auth";
import { getMyStay } from "@/lib/stays";
import { createClient } from "@/lib/supabase/server";
import { parseAmount } from "@/plan";

export type CostFormState = { error?: string };

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

function text(form: FormData, name: string) {
  return String(form.get(name) ?? "").trim();
}

function optionalMonth(form: FormData, name: string): string | null | undefined {
  const value = text(form, name);
  if (!value) return null;
  return MONTH.test(value) ? value : undefined;
}

// Creates a Cost, or updates it when the form carries an id.
export async function saveCost(_: CostFormState, form: FormData): Promise<CostFormState> {
  const student = await getCurrentStudent();
  const stay = await getMyStay(student.id);
  if (!stay) return { error: "Nisi u Erasmus boravku." };

  const name = text(form, "name");
  if (!name) return { error: "Upiši naziv troška." };
  const amount = parseAmount(text(form, "amount"));
  if (amount === null) return { error: "Iznos upiši kao broj, npr. 350 ili 12,50." };
  const categoryId = text(form, "categoryId");
  if (!categoryId) return { error: "Odaberi kategoriju." };

  const recurrence = text(form, "recurrence") === "one_off" ? "one_off" : "monthly";
  const startMonth = recurrence === "monthly" ? optionalMonth(form, "startMonth") : null;
  const endMonth = recurrence === "monthly" ? optionalMonth(form, "endMonth") : null;
  const month = recurrence === "one_off" ? optionalMonth(form, "month") : null;
  if (startMonth === undefined || endMonth === undefined || month === undefined) {
    return { error: "Odaberi mjesec." };
  }
  if (recurrence === "one_off" && !month) return { error: "Odaberi mjesec." };
  if (startMonth && endMonth && startMonth > endMonth) {
    return { error: "Zadnji mjesec ne može biti prije prvog." };
  }

  const fields = {
    name,
    amount_cents: amount,
    category_id: categoryId,
    note: text(form, "note") || null,
    recurrence,
    start_month: startMonth,
    end_month: endMonth,
    month,
  };

  const supabase = await createClient();
  const id = text(form, "id");
  const { data, error } = id
    ? await supabase
        .from("costs")
        .update({ ...fields, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select("id")
    : await supabase
        .from("costs")
        .insert({ ...fields, stay_id: stay.id })
        .select("id");
  if (error || data.length === 0) return { error: "Spremanje nije uspjelo. Pokušaj ponovno." };

  // A new Cost shows up on the overview; an edited one back in the list.
  redirect(id ? "/troskovi" : "/");
}

// A plain delete for now; the Bin replaces it in ticket 09.
export async function deleteCost(id: string): Promise<CostFormState> {
  await getCurrentStudent();
  const supabase = await createClient();
  const { data, error } = await supabase.from("costs").delete().eq("id", id).select("id");
  if (error || data.length === 0) return { error: "Brisanje nije uspjelo. Pokušaj ponovno." };
  redirect("/troskovi");
}
