// Stops a test run unless every Supabase URL and database connection the app
// would use points at this computer (localhost or 127.0.0.1). It reads the env
// files the way Next.js does: `--dev` as `next dev` (with .env.development.local),
// otherwise as `next build` / `next start` (where values given to the command
// itself win over .env.local).
import nextEnv from "@next/env";

const dev = process.argv.includes("--dev");
const { combinedEnv } = nextEnv.loadEnvConfig(process.cwd(), dev, { info() {}, error: console.error }, true);
const env = { ...combinedEnv, ...process.env };

const LOCAL = new Set(["localhost", "127.0.0.1", "[::1]"]);
const local = (value) => {
  try {
    return LOCAL.has(new URL(value).hostname);
  } catch {
    return false;
  }
};

const names = Object.keys(env).filter((name) => /SUPABASE|DATABASE|POSTGRES|DB_URL/.test(name));
const links = names.filter((name) => /URL|HOST/.test(name) || /^[a-z]+:\/\//.test(env[name] ?? ""));
const wrong = links.filter((name) => !local(env[name]));

if (!env.NEXT_PUBLIC_SUPABASE_URL) wrong.push("NEXT_PUBLIC_SUPABASE_URL (missing)");
if (wrong.length) {
  console.error(`Not local, stopping: ${wrong.join(", ")}`);
  process.exit(1);
}
console.log(`Local only (${dev ? "next dev" : "next build/start"}): ${links.map((n) => `${n}=${new URL(env[n]).host}`).join(", ")}`);
