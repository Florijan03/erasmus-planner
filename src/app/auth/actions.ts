"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { LANGUAGE_COOKIE } from "@/i18n/cookie";
import { createClient } from "@/lib/supabase/server";
import { isLanguage } from "@/plan";

async function siteOrigin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

export async function signInWithGoogle() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    // Google asks which account each time, so a refused one isn't used again.
    options: { redirectTo: `${await siteOrigin()}/auth/callback`, queryParams: { prompt: "select_account" } },
  });
  if (error || !data.url) redirect("/prijava?greska=prijava");
  redirect(data.url);
}

// The sign-in page's language, before there is a Student to keep it on;
// back on the same page, with its note.
export async function chooseSignInLanguage(form: FormData) {
  const language = form.get("language");
  if (isLanguage(language))
    (await cookies()).set(LANGUAGE_COOKIE, language, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  const back = String(form.get("back") ?? "");
  redirect(back.startsWith("?") ? `/prijava${back}` : "/prijava");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/prijava");
}
