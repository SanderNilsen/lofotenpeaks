# Uniweb Deployment

The production React app can be deployed to Uniweb from GitHub Actions. The workflow builds the Vite app, verifies the
PHP mountain renderer, and uploads only `dist/` to the live web root. No production Node service is needed.

## Hosting requirements

- Enable a supported PHP version, at least 8.1, with the cURL extension in the Uniweb control panel.
- Allow Apache `.htaccess` rewrites and outbound HTTPS from PHP to the configured Supabase project.
- Exclude `/mountains/*`, `/en/mountains/*`, `/trails/*`, `/en/trails/*`, and `/sitemap.xml` from Uniweb/Varnish page
  caching, and purge existing cached responses on the first deployment. These responses send `Cache-Control: no-store`;
  the proxy must honor it so edits and unpublishing take effect on the next request.

Upload the complete `dist/`, including `.htaccess`, `mountain.php`, and `_server/`. The build packages the public
Supabase URL and anonymous key into `_server/config.json`; Apache denies direct access to `_server/`. There are no new
database migrations or admin steps for this rendering change.

## GitHub Secrets

Add these in GitHub repository settings:

- `SSH_PRIVATE_KEY`: private key for deploy access
- `SSH_HOST`: Uniweb SSH/SFTP hostname
- `SSH_USERNAME`: Uniweb SSH/SFTP username
- `SSH_TARGET_DIR`: live web root path, for example `public_html`
- `SSH_KNOWN_HOSTS`: the Uniweb SSH host-key line obtained through an independent trusted channel
- `VITE_SUPABASE_URL`: Supabase project URL
- `VITE_SUPABASE_ANON_KEY`: Supabase anon key

`SSH_TARGET_DIR` must be the web root, not `/` or `.`.

Obtain the SSH host-key fingerprint from the Uniweb control panel or support and compare it independently before adding
the full known-host line to `SSH_KNOWN_HOSTS`. Do not generate this secret with `ssh-keyscan` inside the deployment job;
that would trust the same network path the key is intended to authenticate.

The workflow deploys with `rsync` over SSH. It builds the Vite app first and uploads only `dist/`, not the repository source files.
Limit the deploy key and Uniweb account to write access on the intended web root wherever the hosting plan permits it.

## Domain Move

When `lofotenpeaks.no` points to Uniweb, update Supabase Auth:

- Site URL: `https://lofotenpeaks.no`
- Redirect URLs:
  - `https://lofotenpeaks.no/*`
  - `https://www.lofotenpeaks.no/*`

## Routing

`public/.htaccess` sends `/mountains/:slug` and `/en/mountains/:slug` to `mountain.php`. PHP queries the existing
anonymous Supabase public guide view by slug and returns the guide content, title, description, canonical, and language
alternates in the first response. React then uses the embedded data to start the existing interactive page. Missing or
unpublished guides return HTTP `404`; API/configuration failures return `503` with `Retry-After` and `noindex`.

Legacy `/trails/:slug` routes (including `/en/trails/:slug`) redirect to a published guide's canonical mountain URL.
`/sitemap.xml` reads published slugs from Supabase on every request and includes both languages. New guides are
discoverable immediately after publication without a rebuild, a hardcoded slug list, or a daily deployment.

Home, directory, map, collections and `/llms.txt` also use PHP. Terms, privacy, guidelines, community and leaderboard introductions use generated HTML. Account, admin and community posting/discussion routes use a noindex SPA shell. See [SEO implementation](../SEO_IMPLEMENTATION.md) for checks. Use `npm run preview:server` for local routing tests.

The same file redirects HTTP and `www` requests to the canonical `https://lofotenpeaks.no` origin and sends HSTS,
clickjacking, MIME-sniffing, referrer, feature-permission, and Content Security Policy headers. The CSP permits only the
origins currently needed by Supabase, OpenStreetMap tiles, Open-Meteo, and consent-enabled Google Analytics. Runtime
styles from styled-components and Leaflet require inline CSS; inline JavaScript and `eval` remain blocked.

## First Deploy Checklist

1. Add all GitHub secrets.
2. Enable HTTPS for `lofotenpeaks.no` and `www.lofotenpeaks.no` in Uniweb.
3. Enable PHP/cURL and configure the Varnish exclusions above.
4. Push to `main` or run the `Deploy to Uniweb` workflow manually, then purge the Uniweb/Varnish cache.
5. Test the homepage, mountain detail routes, login, admin, and Supabase data.
6. With analytics consent disabled and enabled in turn, test maps, weather, account sign-in/PKCE return, check-ins,
   Community, admin image/GPX previews, and analytics collection in the browser console and network panel.
7. Verify canonical redirects and response headers with a cache-busting query:

```bash
curl -I "http://lofotenpeaks.no/mountains?security-check=1"
curl -I "https://www.lofotenpeaks.no/mountains?security-check=1"
curl -I "https://lofotenpeaks.no/?security-check=1"
```

The first two responses must redirect in one hop to the same path on `https://lofotenpeaks.no`. The final response must
include `Strict-Transport-Security`, `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`,
`Referrer-Policy`, and `Permissions-Policy`.

HSTS is intentionally limited to the checked host (no `includeSubDomains` or preload). Do not expand or preload it until
every subdomain has been inventoried and HTTPS continuity is operationally guaranteed.

## Verify mountain rendering

Before deployment, run `npm run build`, `npm run verify:mountain-seo`, and `npm run preview:server`. The integration
checks use a mock Supabase API and do not change live records. Both PHP commands support a `PHP_BIN` override.
The ordinary Vite `dev` and `preview` commands are client-only and do not exercise Apache/PHP responses.

After deployment, request an existing published slug with `curl -i https://lofotenpeaks.no/mountains/YOUR-SLUG` and its
`/en/` equivalent. Check that the response contains the guide heading and description before running JavaScript, plus
the correct title and meta description. A nonexistent slug must return `404`; `/sitemap.xml` must return XML listing
published guides. Check `Cache-Control: no-store` on these responses. Confirm an ordinary Admin edit appears on a fresh
request and review maps, photos, route controls, and account features in the browser.
