"use server";

import { redirect, RedirectType } from "next/navigation";
import { getCurrentStudent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// The database functions enforce who may restore or delete for good, and that
// a Cost of a binned Trip only comes back with its Trip.
async function run(fn: string, form: FormData) {
  await getCurrentStudent();
  const asked = form.get("kind");
  const kind = asked === "trip" || asked === "category" ? asked : "cost";
  const id = String(form.get("id") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.rpc(`${fn}_${kind}`, { [kind]: id });
  if (error) {
    const code = error.message.includes("trip-in-bin")
      ? "putovanje-u-kosu"
      : error.message.includes("category-in-bin")
        ? "kategorija-u-kosu"
        : "nije-uspjelo";
    redirect(`/kos?greska=${code}`, RedirectType.replace);
  }
  redirect("/kos", RedirectType.replace);
}

export async function restore(form: FormData) {
  await run("restore", form);
}

export async function purge(form: FormData) {
  await run("purge", form);
}
