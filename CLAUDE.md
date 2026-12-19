## Agent skills

### Issue tracker

Issues live as local markdown files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## Next.js

This is Next.js 16 with Cache Components on. Its APIs and conventions differ from older versions (for example, `proxy.ts` replaces `middleware.ts`, and reading cookies must happen behind `<Suspense>`). Read the relevant guide in `node_modules/next/dist/docs/` before writing Next.js code, and heed deprecation notices.

## Commands

- `npm run dev`: start the app locally
- `npm test`: run the Plan module tests (Vitest)
- `npm run typecheck` and `npm run lint`: check types and lint
