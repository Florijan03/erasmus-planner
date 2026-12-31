"use server";

import { revalidatePath } from "next/cache";
import { getCurrentStudent } from "@/lib/auth";
import { listCategories } from "@/lib/categories";
import { getCost } from "@/lib/costs";
import { getMyStay } from "@/lib/stays";
import { getTrip } from "@/lib/trips";
import { createClient } from "@/lib/supabase/server";
import {
  canBinCost,
  canEditCost,
  canPlaceInCategory,
  checkSplit,
  normaliseLink,
  MAX_AMOUNT,
  parseAmount,
  type Split,
  type SplitMode,
} from "@/plan";

import type { Dictionary } from "@/i18n/dictionary";

// What went wrong, as a code the form shows in the Student's language.
export type CostError = keyof Dictionary["costForm"]["errors"];
// `done` is the screen to go back to; the form leaves through the history
// (see useLeave), so going back afterwards never returns to the form.
export type CostFormState = { error?: CostError; done?: string; created?: string }; // created: a new Cost's id, to undo it

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

function text(form: FormData, name: string) {
  return String(form.get(name) ?? "").trim();
}

function optionalMonth(form: FormData, name: string): string | null | undefined {
  const value = text(form, name);
  if (!value) return null;
  return MONTH.test(value) ? value : undefined;
}

// The split as typed: percentages and amounts both read as hundredths
// ("60" is 60,00 % or 60,00 €), the units the Plan module uses.
function readSplit(form: FormData, participantIds: string[]): Split | null {
  const raw = text(form, "splitMode");
  const mode: SplitMode = raw === "percent" || raw === "amount" ? raw : "equal";
  const shares = participantIds.map((studentId) => ({
    studentId,
    value: mode === "equal" ? null : parseAmount(text(form, `share_${studentId}`)),
  }));
  if (shares.some((s) => mode !== "equal" && s.value === null)) return null;
  return { mode, shares };
}

// Creates a Cost, or updates it when the form carries an id.
export async function saveCost(_: CostFormState, form: FormData): Promise<CostFormState> {
  const student = await getCurrentStudent();
  const stay = await getMyStay(student.id);
  if (!stay) return { error: "no-stay" };

  const id = text(form, "id");
  const existing = id ? await getCost(id) : null;
  if (id && (!existing || existing.deletedAt)) return { error: "not-editable" };
  const createdBy = existing?.createdBy ?? student.id;

  // A Trip's Cost stays on its Trip, is one-off and uses the Trip Categories.
  const tripId = existing ? (existing.tripId ?? null) : text(form, "tripId") || null;
  const [trip, categories] = await Promise.all([
    tripId ? getTrip(tripId) : null,
    listCategories(student, tripId ? "trip" : "stay"),
  ]);
  if (tripId && !trip) return { error: "no-trip" };
  if (existing && !canEditCost(existing, student.id, trip ? [trip] : [])) {
    return { error: "not-editable" };
  }
  const sharedTrip = !!trip && trip.participantIds.length > 1;

  // Without a name the Cost is called after its Category.
  const name = text(form, "name") || null;
  const amount = parseAmount(text(form, "amount"));
  if (amount === null) return { error: "amount" };
  if (amount === 0) return { error: "amount-zero" };
  if (amount > MAX_AMOUNT) return { error: "amount-too-big" };

  const recurrence = trip || text(form, "recurrence") === "one_off" ? "one_off" : "monthly";
  const startMonth = recurrence === "monthly" ? optionalMonth(form, "startMonth") : null;
  const endMonth = recurrence === "monthly" ? optionalMonth(form, "endMonth") : null;
  const month = recurrence === "one_off" && !trip ? optionalMonth(form, "month") : null;
  if (startMonth === undefined || endMonth === undefined || month === undefined) {
    return { error: "month" };
  }
  if (recurrence === "one_off" && !trip && !month) return { error: "month" };
  if (startMonth && endMonth && startMonth > endMonth) {
    return { error: "month-order" };
  }

  // Only a Cost's creator chooses how it is shared. On a shared Trip a Cost is
  // Shared between everyone on the Trip, Per-person, or one Student's own.
  const asked = text(form, "sharing");
  const sharing: "personal" | "shared" | "per_person" =
    existing && createdBy !== student.id
      ? existing.sharing === "per-person"
        ? "per_person"
        : existing.sharing
      : sharedTrip
        ? asked === "per_person" || asked === "personal"
          ? asked
          : "shared"
        : !trip && asked === "shared"
          ? "shared"
          : "personal";
  const shared = sharing === "shared";
  const stayStudents = stay.students.map((s) => s.id);
  // Who shares someone else's Cost stays as its creator set it: anyone else
  // changing it would change the others' Shares behind their backs.
  const keepsSharers = !!existing && createdBy !== student.id && shared && !sharedTrip;
  const participantIds = !shared
    ? [createdBy]
    : sharedTrip
      ? trip.participantIds
      : keepsSharers
        ? (existing.split?.shares ?? []).map((s) => s.studentId)
        : [createdBy, ...form.getAll("participantIds").map(String)].filter(
            (pid, i, all) => all.indexOf(pid) === i && stayStudents.includes(pid),
          );
  const split = shared ? readSplit(form, participantIds) : null;
  if (shared) {
    if (!split) return { error: "shares" };
    const problem = checkSplit(amount, split);
    if (problem) return { error: problem };
  }

  const category = categories.find((c) => c.id === text(form, "categoryId"));
  if (!category) return { error: "category" };
  if (!canPlaceInCategory(category, participantIds)) {
    return { error: "category-hidden" };
  }

  const url = normaliseLink(text(form, "url"));
  if (url === undefined) return { error: "link" };

  const fields = {
    name,
    amount_cents: amount,
    category_id: category.id,
    note: text(form, "note") || null,
    url,
    recurrence,
    start_month: startMonth,
    end_month: endMonth,
    month,
    sharing,
    split_mode: split?.mode ?? null,
    // Only a Personal Cost on a shared Trip can be Private.
    is_private: sharing === "personal" && sharedTrip && form.get("isPrivate") === "on",
  };

  const supabase = await createClient();
  const { data, error } = existing
    ? await supabase
        .from("costs")
        .update({ ...fields, updated_at: new Date().toISOString() })
        .eq("id", existing.id)
        .select("id")
    : await supabase
        .from("costs")
        .insert({ ...fields, stay_id: stay.id, trip_id: tripId })
        .select("id");
  if (error || data.length === 0) return { error: "save" };
  const costId = data[0].id;

  // Write the wanted Shares first and remove the rest afterwards, so a
  // Participant editing the Cost never loses access halfway.
  if (split) {
    const { error: shareError } = await supabase.from("cost_shares").upsert(
      split.shares.map((s) => ({ cost_id: costId, student_id: s.studentId, value: s.value })),
    );
    if (shareError) return { error: "save-shares" };
  }
  const stale = supabase.from("cost_shares").delete().eq("cost_id", costId);
  const { error: removeError } = split
    ? await stale.not("student_id", "in", `(${participantIds.join(",")})`)
    : await stale;
  if (removeError) return { error: "save-shares" };

  // A new Cost made from a Trip plan item: the item remembers it. Not worth
  // failing the save over, since the Cost itself is saved.
  const planItemId = text(form, "planItemId");
  if (!existing && tripId && planItemId) {
    await supabase.from("trip_plan_items").update({ cost_id: costId }).eq("id", planItemId).eq("trip_id", tripId);
  }

  // Back to the Trip; otherwise a new Cost shows up on the overview and an
  // edited one back where it was opened (the overview or the list).
  const backToOverview = text(form, "returnTo") === "/";
  // The lists beside it on a computer (see Panes) show the change too.
  revalidatePath("/", "layout");
  return {
    done: tripId ? `/putovanje/${tripId}` : existing && !backToOverview ? "/troskovi" : "/",
    created: existing ? undefined : costId,
  };
}

// Back from the Bin right after binning it ("Vrati" in the note). The
// database function decides who may (as in Koš).
export async function restoreCost(id: string): Promise<{ ok: boolean }> {
  await getCurrentStudent();
  const supabase = await createClient();
  const { error } = await supabase.rpc("restore_cost", { cost: id });
  if (error) return { ok: false };
  revalidatePath("/", "layout");
  return { ok: true };
}

// Sends a Cost to the Bin. Only its creator may.
export async function deleteCost(id: string): Promise<CostFormState> {
  const student = await getCurrentStudent();
  const cost = await getCost(id);
  if (!cost || !canBinCost(cost, student.id)) {
    return { error: "only-creator" };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("bin_cost", { cost: id });
  if (error) return { error: "delete" };
  revalidatePath("/", "layout");
  return { done: cost.tripId ? `/putovanje/${cost.tripId}` : "/troskovi" };
}
