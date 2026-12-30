// Signing in as a made-up Student without Google, for testing the app on a
// computer: only in development and only against a Supabase on this computer
// (localhost or 127.0.0.1). Anywhere else the way in does not exist (404).
// The Students and their password are in supabase/seed.sql, which only the
// local database gets.

export const TEST_STUDENTS = {
  ana: "ana@erasmus.test",
  marko: "marko@erasmus.test",
  iva: "iva@erasmus.test",
  petra: "petra@erasmus.test", // a long stay, many Trips and Costs (the rough edges)
  luka: "luka@erasmus.test", // with Ana and Marko in Valencia; only in a database given the extra data by hand
} as const;

export type TestStudent = keyof typeof TEST_STUDENTS;

export const TEST_PASSWORD = "lokalna-lozinka-1";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

export function isLocalUrl(value: string | undefined): boolean {
  if (!value) return false;
  try {
    const url = new URL(value);
    return LOCAL_HOSTS.has(url.hostname);
  } catch {
    return false;
  }
}

export function devLoginAllowed(env: { nodeEnv: string | undefined; supabaseUrl: string | undefined }): boolean {
  return env.nodeEnv === "development" && isLocalUrl(env.supabaseUrl);
}

export function testStudent(name: string | null): TestStudent | null {
  return name && Object.hasOwn(TEST_STUDENTS, name) ? (name as TestStudent) : null;
}
