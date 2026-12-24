## Agent skills

### Issue tracker

Issues live as local markdown files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## Next.js

This is Next.js 16 with Cache Components on. Its APIs and conventions differ from older versions (for example, `proxy.ts` replaces `middleware.ts`, and reading cookies must happen behind `<Suspense>`). Read the relevant guide in `node_modules/next/dist/docs/` before writing Next.js code, and heed deprecation notices.

## Supabase

Migrations live in `supabase/migrations/` and are applied with `npx supabase db push`. This project does **not** grant table access to the `anon` or `authenticated` roles automatically: every new table needs explicit `grant` statements, alongside its Row Level Security policies, or the app's queries fail with no rows.

A `select` policy must not look its own row up through a function that queries the same table (for example `can_see_x(id)`): when the app inserts and asks for the new row back (`.insert().select()`), that lookup can't see the row yet and the insert is refused. Check the row's own columns in the policy instead. When testing policies against the database, test inserts with `returning`, the way the app calls them.

## Commands

- `npm run dev`: start the app locally
- `npm test`: run the Plan module tests (Vitest)
- `npm run typecheck` and `npm run lint`: check types and lint
