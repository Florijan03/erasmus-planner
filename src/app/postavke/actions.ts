"use server";

import { redirect } from "next/navigation";
import { getCurrentStudent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// Saves the name others see. Left empty, the part of the email before the @ is used.
export async function saveName(form: FormData) {
  const student = await getCurrentStudent();
  const name = String(form.get("name") ?? "").trim();
  if (name.length > 40) redirect("/postavke?greska=predugo");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("students")
    .update({ display_name: name || null })
    .eq("id", student.id)
    .select("id");
  if (error || data.length === 0) redirect("/postavke?greska=spremanje");
  redirect("/postavke?spremljeno=ime");
}
