// A production build has no test sign-in: builds the app and serves it as
// production (`next build`, `next start`), with the local Supabase values given
// to the commands (a build reads .env.local, the live project, otherwise), and
// checks /razvoj/prijava answers 404 for every made-up Student.
import { execFileSync, spawn } from "node:child_process";
import { readFileSync } from "node:fs";

const local = Object.fromEntries(
  readFileSync(".env.development.local", "utf8")
    .split("\n")
    .filter((line) => /^[A-Z_]+=/.test(line))
    .map((line) => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1)]),
);
const env = { ...process.env, ...local };
execFileSync("node", ["scripts/check-local-env.mjs"], { env, stdio: "inherit" });
execFileSync("npx", ["next", "build"], { env, stdio: ["ignore", "ignore", "inherit"] });

const PORT = 3100;
const server = spawn("npx", ["next", "start", "-p", String(PORT)], { env, stdio: "ignore", detached: true });
const stop = () => process.kill(-server.pid);
let failed = 0;
try {
  for (let i = 0; ; i++) {
    try {
      await fetch(`http://localhost:${PORT}/prijava`);
      break;
    } catch {
      if (i > 60) throw new Error("next start did not come up");
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  for (const query of ["?kao=ana", "?kao=marko", "?kao=iva", "?kao=admin", ""]) {
    const res = await fetch(`http://localhost:${PORT}/razvoj/prijava${query}`, { redirect: "manual" });
    const ok = res.status === 404 && !res.headers.get("set-cookie");
    if (!ok) failed += 1;
    console.log(`${ok ? "ok" : "not ok"} - production /razvoj/prijava${query} answers ${res.status}${res.headers.get("set-cookie") ? " and sets a cookie" : ""}`);
  }
} finally {
  stop();
}
process.exit(failed ? 1 : 0);
