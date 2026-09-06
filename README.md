# Lofoten Peaks

Lofoten Peaks is being rebuilt as a React information site for mountains and hiking trails in Lofoten, Norway.

## Stack

- React
- Vite
- styled-components
- React Router
- React Leaflet + OpenStreetMap tiles
- Supabase for auth, database, and storage
- PHP for request-time public mountain HTML and the sitemap on Uniweb

## Backend Direction

Supabase is the live source of truth for published mountain guides and account features. Public mountain documents
and `/sitemap.xml` read published guides at request time; publishing, editing, or unpublishing a guide in Admin does not
require a deployment. Supabase tables, policies, and the admin workflow are unchanged.

The current backend includes:

- Supabase Auth for registration/login
- Postgres tables for mountains, trails, user hikes, and comments
- Supabase Storage for administrator-managed guide images and private guide GPX files
- Row Level Security for permissions
- Check-ins and leaderboard tables/views
- Private summit-location verification records separated from public check-in activity
- Versioned Terms acceptance, contribution removal, comment reporting, route corrections, and admin moderation
- Optional Strava OAuth and manual activity synchronization that creates user-confirmed summit suggestions

See:

- `docs/backend-auth-plan.md`
- `docs/admin-cms.md`
- `docs/database-operations.md`
- `docs/security-operations.md`
- `docs/strava-integration.md`
- `supabase/schema.sql`
- `supabase/migrations/20260801000000_privacy_safety_moderation.sql`
- `supabase/migrations/20260801000003_secure_admin_guide_reader.sql`
- `supabase/migrations/20260826000000_security_hardening.sql`

## Project Structure

```txt
public/
  images/
src/
  components/
    common/
    layout/
    mountains/
    trails/
  data/
  features/
    auth/
    home/
    mountains/
    trails/
  lib/
    supabase/
  styles/
supabase/
```

## Running Locally

```bash
npm install
npm run dev
```

## Environment Variables

Copy `.env.example` to `.env.local` when a Supabase project is ready:

```bash
VITE_SUPABASE_URL=your-supabase-project-url
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

The site still builds without these values, but the mountain server and sitemap return `503` until they are configured.
The build packages these same public credentials into `dist/_server/config.json`; no service-role key or additional
Supabase secret is required. Rebuild when changing the project URL or anonymous key.

## Build

```bash
npm run build
```

To test the production mountain responses locally, install a supported PHP version (at least 8.1) with the cURL
extension, then run:

```bash
npm run verify:mountain-seo
npm run preview:server
```

The verification uses a mock Supabase API and does not modify live data. Set `PHP_BIN` if PHP is not on `PATH`.
`npm run dev` and `npm run preview` serve only the Vite client; use `preview:server` to check initial HTML, HTTP status
codes, and the dynamic sitemap. See [Uniweb deployment](docs/deploy-uniweb.md) for PHP and cache configuration.

After applying database privacy migrations, verify the anonymous API boundary:

```bash
npm run verify:public-privacy
```

## Content Note

Starter records must remain drafts until exact coordinates, route geometry, distances, difficulty, access, and safety
notes have been reviewed. Public users can submit route corrections, but only an administrator can change or publish a
guide, its GPX route, or its photos.
