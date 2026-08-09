# Strava Integration

Lofoten Peaks uses Strava only as an optional source of summit check-in suggestions. Users need an active Strava subscription to connect and synchronize activities. A route match does not create a check-in or award points. The user must confirm the suggestion, after which the existing server-authoritative check-in path validates the mountain, prevents duplicate daily rewards, inserts the approved check-in, and triggers the existing badge and leaderboard logic.

## Data Flow

1. The signed-in user starts OAuth from Account Settings.
2. `strava-connect` creates a random, ten-minute, single-use state value and returns the Strava authorization URL.
3. `strava-callback` validates the hashed state, exchanges the code, and stores tokens in the server-only `strava_connections` table.
4. `sync-strava-activities` reads no more than 50 activities from the previous 30 days.
5. Supported hike, walk, run, and trail-run GPS streams are processed in memory and passed to PostGIS as a temporary GeoJSON LineString.
6. Published summits within their configured radius create private suggestions. Full activity routes are not stored.
7. Confirming a suggestion calls `confirm_strava_checkin_suggestion`; dismissing it prevents that activity/summit pair from reappearing.
8. Disconnecting revokes Strava access where possible and removes tokens, imported activities, and suggestions. Confirmed Lofoten Peaks check-ins remain, but Strava identifiers and Strava-derived distance evidence are scrubbed.

Synchronization is manual. There is no webhook endpoint in this version. A future webhook can enqueue or trigger the same synchronization pipeline without changing the matching or confirmation rules.

## 1. Create the Strava Application

Create an application in the Strava developer settings and record its client ID and client secret. An active Strava subscription is required for the API application and the Lofoten Peaks connection is presented to users as requiring an active subscription. Configure the authorization callback domain required by Strava and use this exact callback URL:

```text
https://<SUPABASE_PROJECT_REF>.supabase.co/functions/v1/strava-callback
```

For production, configure `lofotenpeaks.no` in the Strava application where requested. New applications may be restricted by Strava's Single Player Mode or athlete capacity. Do not work around those limits. Complete Strava's review and request increased capacity before offering the integration to more athletes.

Current references:

- [Authentication](https://developers.strava.com/docs/authentication/)
- [API reference](https://developers.strava.com/docs/reference/)
- [Rate limits](https://developers.strava.com/docs/rate-limits/)
- [Webhooks](https://developers.strava.com/docs/webhooks/)
- [API agreement](https://www.strava.com/legal/api)
- [API policy](https://www.strava.com/legal/api_policy)

Review the current Strava terms and the Lofoten Peaks Privacy Policy with a qualified privacy professional before production use.

## 2. Apply the Migration

Take a database backup, then run:

```bash
npx -y supabase db query --linked --file supabase/migrations/20260808000000_strava_suggested_checkins.sql
```

The migration adds the connection, processed-activity, OAuth-state, and suggestion tables; RLS and grants; PostGIS matching; idempotent confirm/dismiss operations; disconnect cleanup; and the updated Privacy Policy version. It does not rewrite or delete existing production check-ins.

## 3. Configure Server Secrets

Set these as Supabase Edge Function secrets, not as frontend `VITE_` variables:

```bash
npx -y supabase secrets set \
  STRAVA_CLIENT_ID="<client-id>" \
  STRAVA_CLIENT_SECRET="<client-secret>" \
  STRAVA_REDIRECT_URI="https://<SUPABASE_PROJECT_REF>.supabase.co/functions/v1/strava-callback" \
  APP_URL="https://lofotenpeaks.no"
```

`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are provided to deployed Supabase Edge Functions. Never commit the Strava client secret, service-role key, access tokens, or refresh tokens.

## 4. Deploy the Edge Functions

```bash
npx -y supabase functions deploy strava-connect
npx -y supabase functions deploy strava-callback --no-verify-jwt
npx -y supabase functions deploy sync-strava-activities
npx -y supabase functions deploy disconnect-strava
```

The callback intentionally disables automatic JWT verification because Strava redirects to it without a Supabase access token. Its single-use OAuth state associates the callback with the signed-in user. The other functions authenticate the Supabase bearer token server-side.

## 5. Local OAuth Testing

Create an uncommitted Edge Function environment file containing the server secrets and serve the functions locally:

```bash
npx -y supabase functions serve --env-file supabase/.env.local
```

For a local callback, set `STRAVA_REDIRECT_URI` to the local function URL accepted by your Strava application, normally:

```text
http://127.0.0.1:54321/functions/v1/strava-callback
```

Set `APP_URL=http://localhost:5173`, start Vite, connect Strava from `/account`, authorize only `activity:read`, and verify the redirect returns to the Profile section. Exact callback-domain behavior can change, so confirm it against Strava's current authentication documentation.

## 6. Manual Verification

1. Connect a test Strava athlete from Account Settings.
2. Confirm that no token value appears in browser network responses or browser-readable table queries.
3. Press **Sync Strava Activities**.
4. Verify missing-GPS and unsupported activities do not stop the whole sync.
5. Verify a route near a published summit creates a private pending suggestion but no `check_ins` row.
6. Confirm one suggestion and verify exactly one approved check-in, the configured points, badge recalculation, and leaderboard credit.
7. Repeat confirmation and synchronization; verify no duplicate suggestion or reward is created.
8. Dismiss a suggestion and synchronize again; verify it remains dismissed.
9. Disconnect Strava and verify tokens, imported activities, and suggestions are removed while a confirmed check-in remains.

## 7. Automated Checks

The SQL tests are transactional and roll back their temporary data:

```bash
npx -y supabase db query --linked --file supabase/tests/strava_suggestions.sql
deno test --allow-env supabase/functions/_shared/strava_test.ts
npm run build
```

The Deno tests mock Strava HTTP responses and never call the live API.

## Operational Limits

- Manual sync only; no webhooks yet.
- Previous 30 days, maximum 50 activities per sync.
- Eligible activity types: Hike, Walk, Run, and TrailRun.
- Full GPS streams are not persisted.
- Route proximity is only a suggestion and is not proof of a summit visit.
- Privacy zones, trimmed routes, weak GPS, or missing streams can prevent or misidentify a match.
- Monitor Strava response headers and dashboard usage before increasing the sync window or athlete capacity.
