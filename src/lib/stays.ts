import "server-only";
import { cache } from "react";
import { studentName } from "@/components/names";
import { DEFAULT_TIME_ZONE, type IsoDate, type Place } from "@/plan";
import { createClient } from "./supabase/server";

export type ErasmusStay = {
  id: string;
  city: string;
  place: Place | null; // the city as the Admin confirmed it; null for a stay saved before that
  timeZone: string; // where "today" is counted
  arrivesOn: IsoDate;
  departsOn: IsoDate;
  students: StudentRef[];
};

// Another Student as shown in the app.
export type StudentRef = { id: string; email: string; name: string };

type StayRow = {
  id: string;
  city: string;
  place_name: string | null;
  place_country: string | null;
  place_country_code: string | null;
  place_lat: number | null;
  place_lng: number | null;
  time_zone: string | null;
  arrives_on: string;
  departs_on: string;
  stay_students: { students: { id: string; email: string; display_name: string | null } | null }[];
};

const STAY_COLUMNS =
  "id, city, place_name, place_country, place_country_code, place_lat, place_lng, time_zone, arrives_on, departs_on, stay_students(students(id, email, display_name))";

function toStay(row: StayRow): ErasmusStay {
  return {
    id: row.id,
    city: row.city,
    place:
      row.place_lat !== null && row.place_lng !== null
        ? {
            name: row.place_name ?? row.city,
            country: row.place_country,
            ...(row.place_country_code ? { countryCode: row.place_country_code } : {}),
            lat: row.place_lat,
            lng: row.place_lng,
          }
        : null,
    timeZone: row.time_zone ?? DEFAULT_TIME_ZONE,
    arrivesOn: row.arrives_on,
    departsOn: row.departs_on,
    students: row.stay_students
      .flatMap((m) => (m.students ? [m.students] : []))
      .map((s) => ({ id: s.id, email: s.email, name: studentName(s.email, s.display_name) }))
      .sort((a, b) => a.name.localeCompare(b.name, "hr")),
  };
}

// The Erasmus Stay the Student is planning, looked up once per request. When
// they belong to several, the most recent one.
export const getMyStay = cache(async (studentId: string): Promise<ErasmusStay | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("erasmus_stays")
    .select(`${STAY_COLUMNS}, mine:stay_students!inner(student_id)`)
    .eq("mine.student_id", studentId)
    .order("arrives_on", { ascending: false })
    .limit(1)
    .returns<StayRow[]>();
  if (error) throw error;
  return data[0] ? toStay(data[0]) : null;
});

// Admin only: every Erasmus Stay.
export async function listStays(): Promise<ErasmusStay[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("erasmus_stays")
    .select(STAY_COLUMNS)
    .order("arrives_on", { ascending: false })
    .returns<StayRow[]>();
  if (error) throw error;
  return data.map(toStay);
}

export type Invitation = { email: string; isAdmin: boolean; signedIn: boolean };

// Admin only: the invited emails, and whether each has signed in yet
// (only signed-in Students can be added to an Erasmus Stay).
export async function listInvitations(): Promise<{
  invitations: Invitation[];
  students: { id: string; email: string }[];
}> {
  const supabase = await createClient();
  const [invited, students] = await Promise.all([
    supabase.from("invited_emails").select("email, is_admin").order("email"),
    supabase.from("students").select("id, email").order("email"),
  ]);
  if (invited.error) throw invited.error;
  if (students.error) throw students.error;

  const signedIn = new Set(students.data.map((s) => s.email));
  return {
    invitations: invited.data.map((i) => ({
      email: i.email,
      isAdmin: i.is_admin,
      signedIn: signedIn.has(i.email),
    })),
    students: students.data.filter((s) =>
      invited.data.some((i) => i.email === s.email),
    ),
  };
}
