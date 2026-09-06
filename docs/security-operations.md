# Security Operations

These controls require service or hosting configuration and cannot be completed by shipping the frontend alone.

## Supabase authentication

The production review on 2026-08-26 found email auto-confirm enabled. Before relying on accounts in production:

1. Disable automatic email confirmation and configure a production SMTP sender.
2. Keep the Site URL on `https://lofotenpeaks.no` and allow only reviewed callback URLs.
3. Test registration, confirmation, sign-in, sign-out, PKCE callback handling, token refresh, and account deletion.
4. Set a server-side password minimum of at least eight characters and review leaked-password protection, CAPTCHA, and
   Auth rate limits in the Supabase dashboard.
5. Enrol administrator accounts in MFA, add an enrolment/challenge flow, and require an AAL2 session for administrator
   RPCs before treating the CMS as MFA-protected.

Do not put service-role keys, SMTP credentials, CAPTCHA secrets, or OAuth client secrets in `VITE_` variables. Browser
configuration is limited to the public project URL and publishable/anonymous key.

## Database deployment

Take a verified backup, apply missing migrations in timestamp order, and run every SQL assertion listed in
`docs/database-operations.md`. Then run the anonymous privacy check and public-data bounds audit. The new constraints
marked `NOT VALID` protect new or changed rows immediately; validate them after private historical rows have been
reviewed and corrected.

The `mountain-images` bucket is public because published guide images need stable public URLs. Database policy now hides
draft image metadata, but the underlying object remains retrievable by anyone who already knows its URL. Do not place
confidential or unlicensed draft media in that bucket. Full draft confidentiality requires a separate private draft
bucket, signed previews, and a publish-time copy/move workflow.

## Dependencies

Run both `npm audit` and `npm audit --omit=dev` before releases. The non-breaking 2026-08-26 remediation updated the
React Router 6 patch line and affected build-tool transitives. Two moderate React Router advisories still require a
breaking move to React Router 7.18 or later. Until that migration is tested, keep every data-derived internal path behind
the shared slug/URL validation helpers. Public mountain documents now use a PHP renderer with an inert JSON bootstrap;
the browser starts the existing React app with `createRoot`, without React Router's SSR hydration APIs. Reassess the
SSR-hydration advisory if that initialization changes; it remains visible in the dependency audit.

## Deployment

Follow `docs/deploy-uniweb.md`, including independent SSH host-key verification, cache purge, canonical redirect checks,
and browser testing with analytics consent both off and on. Do not broaden CSP origins to resolve an error until the
request has been traced to an expected application feature.

Mountain HTML and the sitemap use only the same anonymous Supabase credentials as the browser, packaged at build time;
they do not use a service-role key. Keep PHP on a supported release and configure the documented Varnish exclusions so
unpublished guides are not served from an older cache. Missing guides return `404`, while an unavailable Supabase API
returns `503` with `Retry-After` and `noindex`.
