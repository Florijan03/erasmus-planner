import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { studentName } from "@/components/names";
import { isLanguage, type Language } from "@/plan";
import { createClient } from "./supabase/server";

export type Student = {
  id: string;
  email: string;
  name: string; // as shown to others
  chosenName: string | null; // the name set in Postavke, if any
  language: Language; // the app's language for this Student
  isAdmin: boolean;
};

// The single place that decides who the current Student is, looked up once per
// request. Redirects to sign-in when there is no session or the email isn't invited.
export const getCurrentStudent = cache(async (): Promise<Student> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) redirect("/prijava");

  const { data: student } = await supabase
    .from("students")
    .select("id, email, display_name, language, is_admin")
    .eq("id", userId)
    .maybeSingle();
  if (!student) redirect("/prijava?greska=nije-pozvan");

  return {
    id: student.id,
    email: student.email,
    name: studentName(student.email, student.display_name),
    chosenName: student.display_name,
    language: isLanguage(student.language) ? student.language : "hr",
    isAdmin: student.is_admin,
  };
});

// For the admin page and its actions. Everyone else is sent to the overview.
// (Row Level Security enforces the same rule in the database.)
export async function requireAdmin(): Promise<Student> {
  const student = await getCurrentStudent();
  if (!student.isAdmin) redirect("/");
  return student;
}
