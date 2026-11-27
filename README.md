<<<<<<< HEAD
# Cubing Library

A React + Vite + Tailwind application with React Router, Supabase Auth/PostgreSQL/RLS, and cubing.js. JavaScript throughout. Hosting configuration targets Vercel.

## Run locally

Use Node 22.12+ (Node 24 recommended).

```powershell
npm.cmd ci
npm.cmd run dev
```

On Windows, `npm.cmd` works when PowerShell blocks `npm.ps1`. On other systems, use `npm`.

Without environment variables the app opens in an explicitly labeled local development mode: 21 case names, a T-perm setup and algorithm fixture, and browser validation. There are **no seeded community-verified algorithms**. Twenty case definitions still need independent curation.

## Connect Supabase

1. Create a Supabase project. Use the Supabase CLI and Docker for the full local backend, or link the CLI to a dedicated development project.
2. Apply `supabase/migrations/202611210001_foundation.sql`, then `supabase/seed.sql`. With a local Supabase CLI installation: `supabase start` and `supabase db reset`. For a hosted project, apply the migration using the SQL editor or `supabase db push`, then run the seed separately. Do not reset an existing production database.
3. Copy `.env.example` to `.env`; enter the project URL and **publishable** key. Never put service-role or secret keys in a `VITE_` variable.
4. Configure Auth email confirmation and URL allowlists. Add your actual Vite port and eventual Vercel origin. Production email delivery and password recovery require configuration before public launch.
5. Deploy the Edge function using `supabase functions deploy validate-submission`. Its explicit JavaScript entrypoint and Deno import map are configured in the repository. Supabase supplies its server-side environment variables.
6. Restart Vite. In connected mode, database errors are reported; the app never silently replaces live data with fixtures.
7. Create two separate accounts and sign in to initialize their profiles. Grant the designated reviewer a role through the SQL editor:

```sql
insert into public.user_roles(profile_id, role)
select id, 'reviewer' from public.profiles where username = 'your_reviewer_username';
```

Keep role administration in trusted SQL access for v0.1. Grant `admin` only when required. Administrators also cannot review their own submissions.

## Check the implementation

```powershell
npm.cmd test
npm.cmd run build
```

Tests run actual PostgreSQL migrations and RLS policies using PGlite with mocked Supabase Auth identity. This does **not** replace testing the hosted API or the Edge runtime against a real Supabase project.

With a local server running and Microsoft Edge installed:

```powershell
$env:TEST_BASE_URL = 'http://127.0.0.1:5173'
npm.cmd run test:browser
```

Set `BROWSER_CHANNEL=chrome` to use installed Chrome instead. The browser test expects local development mode and writes ignored screenshots to `tests/e2e/`.

## Deploy to Vercel

Import the repository into Vercel as a Vite project. Build: `npm run build`; output: `dist`. Add the two public environment variables, configure Supabase Auth URLs for the deployment, and deploy the Edge function separately. `vercel.json` supplies SPA routing. No remote deployment or GitHub repository is created by this checkout.

## Current scope

- Responsive catalog, search, published filter, case details and lazy-loaded interactive playback.
- Auth, automatic public profile creation, browser-local drafts, frozen submissions and source attribution.
- Shared bounded validation; authoritative Edge checks with authenticated, caller-scoped reads.
- Review queue, owner withdrawal, independent approval/rejection, immutable revision history and stale-edit protection.
- RPC-only mutations and protected role assignment. Admin algorithm withdrawal has an audited RPC; its management UI is deferred.
- A 17-event catalog foundation. Only 3×3 PLL validation is implemented; only T-perm has a development definition.

Before public launch: curate every PLL definition; independently review licensed initial content; test deployed Auth/Edge flows; add password recovery and an account deletion/anonymization workflow; verify source policy, production email, abuse controls, backups and monitoring. The current input subset intentionally excludes rotations, slices, wide moves, grouping and commutators.

See [architecture](docs/architecture.md), [validation policy](docs/validation-policy.md), and [attribution policy](docs/attribution-policy.md).
=======
# Cubing-Library
A contribution oriented puzzle algorithm library.
>>>>>>> 0012ab495f92ebd6f29ba7ba4a24057169924788
