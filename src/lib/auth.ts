import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";

export type Student = {
  id: string;
  email: string;
  isAdmin: boolean;
};

// The single place that decides who the current Student is.
// Redirects to sign-in when there is no session or the email isn't invited.
export async function getCurrentStudent(): Promise<Student> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/prijava");

  const { data: student } = await supabase
    .from("students")
    .select("id, email, is_admin")
    .eq("id", user.id)
    .maybeSingle();
  if (!student) redirect("/prijava?greska=nije-pozvan");

  return { id: student.id, email: student.email, isAdmin: student.is_admin };
}

// For the admin page and its actions. Everyone else is sent to the overview.
// (Row Level Security enforces the same rule in the database.)
export async function requireAdmin(): Promise<Student> {
  const student = await getCurrentStudent();
  if (!student.isAdmin) redirect("/");
  return student;
}
