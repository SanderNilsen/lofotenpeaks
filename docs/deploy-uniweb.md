# Uniweb Deployment

The production React app can be deployed to Uniweb from GitHub Actions. The workflow builds the Vite app and uploads only `dist/` to the live web root.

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

`public/.htaccess` is included so Apache serves React routes through `index.html`. This is required for direct refreshes on routes like `/mountains/reinebringen`, `/account`, and `/admin`.

The same file redirects HTTP and `www` requests to the canonical `https://lofotenpeaks.no` origin and sends HSTS,
clickjacking, MIME-sniffing, referrer, feature-permission, and Content Security Policy headers. The CSP permits only the
origins currently needed by Supabase, OpenStreetMap tiles, Open-Meteo, and consent-enabled Google Analytics. Runtime
styles from styled-components and Leaflet require inline CSS; inline JavaScript and `eval` remain blocked.

## First Deploy Checklist

1. Add all GitHub secrets.
2. Enable HTTPS for `lofotenpeaks.no` and `www.lofotenpeaks.no` in Uniweb.
3. Push to `main` or run the `Deploy to Uniweb` workflow manually.
4. Purge the Uniweb/Varnish cache so redirects and headers are not hidden by older responses.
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
