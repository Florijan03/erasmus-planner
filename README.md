# Erasmus planer

A private, mobile-friendly web app for planning the costs of an Erasmus Stay. Interface in Croatian, Naranča design.
Next.js 16 + Supabase, hosted on Vercel. Domain vocabulary: `GLOSSARY.md`. Spec and tickets: `.scratch/cost-planning/`.

## Run locally

```sh
npm install
cp .env.example .env.local   # then fill in the two Supabase values
npm run dev                  # http://localhost:3000
npm test                     # Plan module tests
```

## One-time setup (needs your accounts)

### 1. Supabase project

1. Create a project at [supabase.com](https://supabase.com) (region: EU, for example Frankfurt).
2. **SQL Editor**: run `supabase/migrations/0001_students_and_invitations.sql`, then `0002_seed_admin.sql` (it invites the Admin's email).
3. **Project Settings → API Keys**: copy the project URL and the *publishable* key into `.env.local`.

### 2. Google sign-in

1. In [Google Cloud Console](https://console.cloud.google.com/): create a project, set up the **OAuth consent screen** (External), then create an **OAuth client ID** of type *Web application*.
2. Under *Authorized redirect URIs* add `https://<your-project-ref>.supabase.co/auth/v1/callback`.
3. In Supabase, go to **Authentication → Sign In / Providers → Google**, enable it, and paste in the client ID and secret.
4. In Supabase, go to **Authentication → URL Configuration**:
   - Set *Site URL* to your Vercel address once you have it.
   - Add these *Redirect URLs*: `http://localhost:3000/auth/callback` and `https://<your-vercel-domain>/auth/callback`.

### 3. Vercel

1. Push this repository to GitHub and import it at [vercel.com/new](https://vercel.com/new).
2. Add the environment variables `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. Deploy, then add the Vercel domain to Supabase (step 2.4).

### 4. On the iPhone

Open the Vercel address in Safari, then tap **Share → Add to Home Screen**.

## Inviting a Student

Until the Admin page exists (ticket 02), add an invite in the Supabase SQL Editor:

```sql
insert into public.invited_emails (email) values ('prijatelj@gmail.com');
```
