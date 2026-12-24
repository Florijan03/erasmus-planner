// Runs the database tests in supabase/tests against the linked (live)
// Supabase project, without Docker. Each file is one transaction that ends in
// ROLLBACK, so nothing is kept; its pgTAP results are printed, and the run
// fails if any check fails or a file doesn't run all its planned checks.
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";

const dir = "supabase/tests";
const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
let failed = 0;

for (const file of files) {
  console.log(`\n# ${file}`);
  let lines;
  try {
    const out = execFileSync("npx", ["supabase", "db", "query", "--remote", "--yes", "-o", "json", "-f", `${dir}/${file}`], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    lines = JSON.parse(out.slice(out.indexOf("{"))).rows.map((r) => r.line).flatMap((l) => l.split("\n"));
  } catch (error) {
    console.log(`not ok - ${file} did not run: ${String(error.stdout || error.message).slice(0, 500)}`);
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
