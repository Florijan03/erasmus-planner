"use server";

import { cookies } from "next/headers";
import { redirect, RedirectType } from "next/navigation";
import { LANGUAGE_COOKIE } from "@/i18n/cookie";
import { getCurrentStudent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isLanguage } from "@/plan";

// Saves the name others see. Left empty, the part of the email before the @ is used.
export async function saveName(form: FormData) {
  const student = await getCurrentStudent();
  const name = String(form.get("name") ?? "").trim();
  if (name.length > 40) redirect("/postavke?greska=predugo", RedirectType.replace);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("students")
    .update({ display_name: name || null })
    .eq("id", student.id)
    .select("id");
  if (error || data.length === 0) redirect("/postavke?greska=spremanje", RedirectType.replace);
  redirect("/postavke?spremljeno=ime", RedirectType.replace);
}

// The app's language for this Student. Kept on their record (all devices) and
// in a cookie, so the sign-in page speaks it too.
export async function saveLanguage(form: FormData) {
  const student = await getCurrentStudent();
  const language = form.get("language");
  if (!isLanguage(language)) redirect("/postavke", RedirectType.replace);

  const supabase = await createClient();
  const { error } = await supabase.from("students").update({ language }).eq("id", student.id);
  if (error) redirect("/postavke?greska=spremanje", RedirectType.replace);

  (await cookies()).set(LANGUAGE_COOKIE, language, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  redirect("/postavke", RedirectType.replace);
}
