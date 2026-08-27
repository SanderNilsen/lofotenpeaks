# Database Operations

This project uses Supabase as the backend for auth, guide content, check-ins, comments, and user hikes.

## SQL Files

- `supabase/schema.sql`: base schema for a new Supabase project
- `supabase/admin.sql`: admin CMS policies, views, storage buckets, and admin RPC functions
- `supabase/community.sql`: check-in RPC and leaderboard progress view
- `supabase/migrations/20260801000000_privacy_safety_moderation.sql`: private location evidence, versioned legal acceptance, self-service account controls, reporting, moderation, and route review dates
- `supabase/migrations/20260801000001_legacy_check_in_compatibility.sql`: temporary five-argument check-in RPC compatibility without re-exposing location evidence
- `supabase/migrations/20260801000002_admin_guide_view_security_invoker.sql`: makes the admin guide view enforce the querying user's permissions and RLS policies
- `supabase/migrations/20260801000003_secure_admin_guide_reader.sql`: preserves the admin view contract while keeping private guide fields behind a server-side admin check
- `supabase/migrations/20260802000000_leaderboard_badges.sql`: server-calculated leaderboard periods and metrics, badge definitions, idempotent badge reconciliation, indexes, and historical badge backfill
- `supabase/migrations/20260802000001_limit_check_in_radius.sql`: constrains the administrator-configured summit check-in radius to 25-200 metres
- `supabase/migrations/20260808000000_strava_suggested_checkins.sql`: optional Strava OAuth storage, manual activity sync records, PostGIS route matching, private suggestions, authoritative confirmation, and disconnect cleanup
- `supabase/migrations/20260809000000_community_forum.sql`: Community discussions, replies, reports, ownership controls, and account-deletion integration
- `supabase/migrations/20260810000000_localized_guide_content.sql`: Norwegian guide-content overlays with published-parent access policies
- `supabase/migrations/20260826000000_security_hardening.sql`: profile column privileges, stored-link and slug constraints, route bounds, draft-image visibility, request caps, and recent-login enforcement
- `supabase/tests/privacy_safety_access.sql`: read-only assertions for critical grants, RLS, and RPC access
- `supabase/tests/privacy_safety_behaviour.sql`: rollback-only owner/admin, moderation, rate-limit, and deletion behaviour tests
- `supabase/tests/leaderboard_badges.sql`: rollback-only ranking, timeframe, badge, idempotency, and public-field assertions
- `supabase/tests/strava_suggestions.sql`: rollback-only Strava grant, route matching, boundary, duplicate, confirmation, and disconnect assertions
- `supabase/tests/community_forum.sql`: rollback-only Community ownership, visibility, moderation, and account-deletion assertions
- `supabase/tests/security_hardening.sql`: read-only assertions for profile privileges, validation constraints, RPC grants, request caps, and recent-login enforcement
- `scripts/verify-public-privacy.sh`: direct anonymous REST test proving precise coordinate queries are blocked
- `scripts/audit-public-data.mjs`: value-free counts for legacy public rows that violate new URL, slug, length, or route bounds

## Apply Order

For a fresh project, run:

```bash
npx -y supabase db query --linked --file supabase/schema.sql
npx -y supabase db query --linked --file supabase/admin.sql
npx -y supabase db query --linked --file supabase/community.sql
npx -y supabase db query --linked --file supabase/migrations/20260801000000_privacy_safety_moderation.sql
npx -y supabase db query --linked --file supabase/migrations/20260801000001_legacy_check_in_compatibility.sql
npx -y supabase db query --linked --file supabase/migrations/20260801000002_admin_guide_view_security_invoker.sql
npx -y supabase db query --linked --file supabase/migrations/20260801000003_secure_admin_guide_reader.sql
npx -y supabase db query --linked --file supabase/migrations/20260802000000_leaderboard_badges.sql
npx -y supabase db query --linked --file supabase/migrations/20260802000001_limit_check_in_radius.sql
npx -y supabase db query --linked --file supabase/migrations/20260808000000_strava_suggested_checkins.sql
npx -y supabase db query --linked --file supabase/migrations/20260809000000_community_forum.sql
npx -y supabase db query --linked --file supabase/migrations/20260810000000_localized_guide_content.sql
npx -y supabase db query --linked --file supabase/migrations/20260826000000_security_hardening.sql
npx -y supabase db query --linked --file supabase/tests/privacy_safety_access.sql
npx -y supabase db query --linked --file supabase/tests/privacy_safety_behaviour.sql
npx -y supabase db query --linked --file supabase/tests/leaderboard_badges.sql
npx -y supabase db query --linked --file supabase/tests/strava_suggestions.sql
npx -y supabase db query --linked --file supabase/tests/community_forum.sql
npx -y supabase db query --linked --file supabase/tests/security_hardening.sql
npm run verify:public-privacy
npm run audit:public-data
```

After setup, create and edit mountains, trails, GPX routes, images, and guide notes through `/admin` so Supabase remains the live source of truth. A fresh project starts without guide content until an administrator adds it.

For the existing project, take a database backup and then run:

```bash
npx -y supabase db query --linked --file supabase/migrations/20260801000000_privacy_safety_moderation.sql
npx -y supabase db query --linked --file supabase/migrations/20260801000001_legacy_check_in_compatibility.sql
npx -y supabase db query --linked --file supabase/migrations/20260801000002_admin_guide_view_security_invoker.sql
npx -y supabase db query --linked --file supabase/migrations/20260801000003_secure_admin_guide_reader.sql
npx -y supabase db query --linked --file supabase/migrations/20260802000000_leaderboard_badges.sql
npx -y supabase db query --linked --file supabase/migrations/20260802000001_limit_check_in_radius.sql
npx -y supabase db query --linked --file supabase/migrations/20260808000000_strava_suggested_checkins.sql
npx -y supabase db query --linked --file supabase/migrations/20260809000000_community_forum.sql
npx -y supabase db query --linked --file supabase/migrations/20260810000000_localized_guide_content.sql
npx -y supabase db query --linked --file supabase/migrations/20260826000000_security_hardening.sql
npx -y supabase db query --linked --file supabase/tests/privacy_safety_access.sql
npx -y supabase db query --linked --file supabase/tests/privacy_safety_behaviour.sql
npx -y supabase db query --linked --file supabase/tests/leaderboard_badges.sql
npx -y supabase db query --linked --file supabase/tests/strava_suggestions.sql
npx -y supabase db query --linked --file supabase/tests/community_forum.sql
npx -y supabase db query --linked --file supabase/tests/security_hardening.sql
npm run verify:public-privacy
npm run audit:public-data
```

Before applying files to an existing project, compare the linked project's migration history and run only files that
have not already been applied. The security-hardening migration adds checks as `NOT VALID`: they protect new and changed
rows immediately without making deployment depend on historical editorial or moderation data. Audit older rows, correct
any violations, then validate each constraint in a reviewed follow-up migration.

The leaderboard/badge migration performs an idempotent backfill for every existing profile as part of the same transaction. Re-running the migration is safe for badge awards because `(user_id, badge_id)` is unique and every award is reconciled from approved source records. The rollback-only test file can be run again at any time after the migration.

The same SQL can also be pasted into the Supabase SQL editor if the CLI is unavailable.

## Backup Before Larger Changes

Before running destructive migrations or changing policies, create a backup:

1. Open Supabase Dashboard.
2. Go to Project Settings -> Database -> Backups.
3. Download or restore from the latest backup depending on your plan.

For local records of schema/data changes, you can also dump the linked database:

```bash
mkdir -p supabase/backups
npx -y supabase db dump --linked --file supabase/backups/latest.sql
```

Do not commit real `.env.local`, Supabase tokens, service role keys, or exported private user data.

## Safety Rules

- Prefer publishing/drafting guides over deleting them.
- Delete a guide only when its connected check-ins and comments can also be removed.
- Review pending hike recommendations, comment reports, and route corrections in `/admin`.
- Keep administrator GPX originals in the private `trail-gpx` bucket; publish only parsed route geometry.
- Never add precise check-in coordinates back to `public.check_ins` or a public view.
- Treat the legacy check-in wrapper as temporary frontend compatibility, not permission to weaken privacy controls.
- Run `npm run build` after frontend or SQL API changes that affect page data.
- Keep email confirmation enabled and test the production SMTP sender and canonical `https://lofotenpeaks.no` redirect.
- Require MFA for administrator accounts and enforce an AAL2 session at the administrator boundary before relying on the CMS for sensitive operations.

## Emergency Frontend Rollback

If the previous frontend must be redeployed after the privacy migration, apply:

```bash
npx -y supabase db query --linked --file supabase/migrations/20260801000001_legacy_check_in_compatibility.sql
```

This restores the old five-argument check-in RPC only. It intentionally preserves private location storage and the new
access controls. A full database rollback must use a verified backup and a separately reviewed migration.
