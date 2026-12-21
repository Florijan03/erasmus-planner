# 01: Project skeleton and invite-only sign-in

**What to build:** An invited Student can open the app on their iPhone or desktop, sign in with Google, and land on an (empty) Erasmus Stay overview in Croatian. Anyone whose email isn't invited is refused. The project is set up as Next.js (TypeScript) + Supabase, deployed to Vercel, installable as a PWA. An empty Plan domain module exists with Vitest running, ready for test-first work. See spec: `.scratch/cost-planning/spec.md`.

**Blocked by:** None (can start immediately)

**Status:** done

**Done (2026-12-21):** the owner set up Supabase, Google sign-in and Vercel, and signed in successfully. Migration 0003 added the table grants this Supabase project doesn't give by default. Not yet confirmed: adding it to the iPhone home screen, and staying signed in across days.

**Progress (2026-12-19):** All the code is written and checked: typecheck, lint, tests and production build pass, and a smoke test with fake Supabase settings showed the redirect to /prijava, the "not invited" message, the icons and the manifest working. Still to do by the owner, following `README.md`: create the Supabase project and run the migrations, set up Google sign-in, and deploy to Vercel. The unticked items are written but can only be verified then. Test a real sign-in with an invited and an uninvited Google account.

- [x] Next.js (TypeScript, App Router) app connected to a Supabase project and deployed to Vercel
- [ ] Web app manifest and icons make the app installable to the iPhone home screen, and it works in a desktop browser
- [x] Google is the only sign-in provider
- [x] An invited-emails list exists. After the Google sign-in, an email not on the list gets no session and sees a clear Croatian message that the app is private
- [x] One Student is seeded as the Admin (the owner's email)
- [ ] A signed-in Student stays signed in between visits
- [x] After sign-in, the Student sees an empty Erasmus Stay overview screen, with all interface text in Croatian
- [x] A Plan domain module (pure TypeScript, no I/O) exists with a passing Vitest test suite
- [x] Money formatting helper renders cents as `hr-HR` euro (for example 123456 → "1.234,56 €"), covered by a test
- [x] Naranča design tokens are in place (colours cream, orange, leaf green; fonts DM Serif Display and DM Sans; dark mode), taken from the prototype `prototypes/ui-screens.prototype.html`, variant C
