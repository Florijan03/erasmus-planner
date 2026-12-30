// Runs the database tests in supabase/tests against the local Supabase
// (`supabase start`, in Docker), never the live one: it stops unless the app's
// Supabase settings are local and the database answers on this computer. Each
// file is one transaction that ends in ROLLBACK, as in test-db.mjs.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";

// The Supabase CLI needs docker; OrbStack keeps it in ~/.orbstack/bin.
process.env.PATH = `${homedir()}/.orbstack/bin:${process.env.PATH}`;

execFileSync("node", ["scripts/check-local-env.mjs", "--dev"], { stdio: "inherit" });
const status = JSON.parse(execFileSync("npx", ["supabase", "status", "-o", "json"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
const dbHost = new URL(status.DB_URL).hostname;
if (!["127.0.0.1", "localhost"].includes(dbHost)) {
  console.error(`The database is not local (${dbHost}), stopping.`);
  process.exit(1);
}

const DB_CONTAINER = "supabase_db_erasmus_planner"; // supabase_db_<project_id> of supabase/config.jsonc
const dir = "supabase/tests";
const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
let failed = 0;

for (const file of files) {
  console.log(`\n# ${file}`);
  let lines;
  try {
    // psql in the local database's container (the local `db query` takes one
    // statement at a time): it prints the TAP lines the file collects.
    const out = execFileSync("docker", ["exec", "-i", DB_CONTAINER, "psql", "-U", "postgres", "-d", "postgres", "-At", "-q", "-v", "ON_ERROR_STOP=1"], {
      encoding: "utf8",
      input: readFileSync(`${dir}/${file}`, "utf8"),
      stdio: ["pipe", "pipe", "pipe"],
    });
    lines = out.split("\n").filter((l) => /^(\d+\.\.\d+|ok |not ok |#)/.test(l));
  } catch (error) {
    console.log(`not ok - ${file} did not run: ${String(error.stderr || error.stdout || error.message).slice(0, 800)}`);
    failed += 1;
    continue;
  }
  for (const line of lines) console.log(line);
  const planned = Number(/^1\.\.(\d+)/m.exec(lines.join("\n"))?.[1] ?? 0);
  const passed = lines.filter((l) => /^ok \d+/.test(l)).length;
  const bad = lines.filter((l) => /^not ok/.test(l)).length;
  if (bad || passed !== planned) failed += 1;
}

console.log(failed ? `\n${failed} file(s) failed` : `\nAll ${files.length} files passed`);
process.exit(failed ? 1 : 0);
