"use server";

import { redirect } from "next/navigation";
import { getCurrentStudent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// The database functions enforce who may restore or delete for good, and that
// a Cost of a binned Trip only comes back with its Trip.
async function run(fn: string, form: FormData) {
  await getCurrentStudent();
  const kind = form.get("kind") === "trip" ? "trip" : "cost";
  const id = String(form.get("id") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.rpc(`${fn}_${kind}`, { [kind]: id });
  if (error) {
    redirect(`/kos?greska=${error.message.includes("trip-in-bin") ? "putovanje-u-kosu" : "nije-uspjelo"}`);
  }
  redirect("/kos");
}

export async function restore(form: FormData) {
  await run("restore", form);
}

export async function purge(form: FormData) {
  await run("purge", form);
}
