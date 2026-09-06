# Localization

Lofoten Peaks supports Norwegian Bokmål (`nb-NO`) and English (`en`). Norwegian is the default language.

## Public URLs

| Language | Homepage | Map | Example guide |
| --- | --- | --- | --- |
| Norsk | `/` | `/map` | `/mountains/reinebringen` |
| English | `/en/` | `/en/map` | `/en/mountains/reinebringen` |

Mountain slugs stay the same in both languages. The language switcher performs a normal navigation to the equivalent URL, so a language is never selected only through a cookie or client-side redirect.

The previous English root URLs now serve Norwegian. The preserved English content is available under `/en/`; root URLs must not redirect to `/en/` because the root is the canonical Norwegian location.

## UI translations

Shared UI copy lives in:

- `src/i18n/nb.js`
- `src/i18n/en.js`
- `src/i18n/I18nProvider.jsx`
- `src/i18n/config.js`

Use semantic keys through `t('namespace.key')`. Do not add inline `locale === 'nb'` copy to components. English is the safe fallback for a missing UI value, and development builds log missing keys without displaying raw keys to visitors.

Only the active locale dictionary is loaded during normal startup. The English dictionary is fetched as a fallback only if an unexpected Norwegian key is missing. The production build runs the localization verifier first, so dictionary mismatches block deployment.

Dates and numbers must use `formatDate`, `formatNumber`, or the locale tag from `useI18n()`.

## Editorial guide translations

Language-independent mountain and trail facts remain in the existing tables. These include IDs, slugs, coordinates, difficulty values, distance, elevation, points, check-in relationships, GPX routes, and image files.

Localized editorial copy is stored in:

- `mountain_translations`
- `trail_translations`
- `trail_image_translations`

Apply `supabase/migrations/20260810000000_localized_guide_content.sql` before publishing the localized frontend. The migration is additive and does not replace existing English content.

The base mountain and trail rows remain the English source. Norwegian translation rows overlay those fields on Norwegian pages. A blank or missing Norwegian value falls back to English, so public sections do not disappear and the guide identity is never duplicated.

## Admin workflow

1. Open the guide in Admin.
2. Maintain the existing base fields as the English source.
3. Open **Norwegian Editorial Content**.
4. Enter the Norwegian summary, route description, planning fields, safety notes, SEO copy, and image alt text.
5. Save with **Update guide**.
6. Confirm the list status shows `Norsk ✓` and review both the root guide URL and its `/en/` equivalent.

The status can show missing or in-progress translations. These states are visible only in Admin; public pages use the safe English fallback.

Do not use runtime machine translation for editorial content. Norwegian route and safety copy should be reviewed by someone familiar with the route and local terminology.

## User-generated content

Community discussions, replies, comments, biographies, display names, and user recommendations are shared records and remain exactly as submitted. Only surrounding controls and labels are localized.

Standalone Community discussion pages use one Norwegian-root canonical identity even when the surrounding UI is viewed under `/en/`. This avoids indexing duplicate copies of the same user-written post.

## SEO and sitemap

Public mountain HTML and metadata are rendered by PHP at request time for both `/mountains/:slug` and
`/en/mountains/:slug`. Norwegian editorial translations overlay the English source using the same fallback rules as
React. The initial HTML includes self-referencing canonicals and reciprocal `nb`, `en`, and `x-default` alternate links;
`Seo.jsx` maintains these when navigating in the client. Open Graph copy and structured-data labels follow the locale.

`/sitemap.xml` queries published Supabase guides at request time and lists both language URLs. Admin publication,
editing, and removal need no rebuild. There are no fallback mountain slugs; an unavailable API returns `503`.
`npm run sitemap` optionally exports the current XML to standard output using `dist/_server/render.php`. It requires
an existing build with Supabase configuration and PHP with cURL, and supports `PHP_BIN`. The deployed sitemap is always
generated on request; there is no static sitemap file. See [deployment configuration](deploy-uniweb.md) for PHP and
cache requirements, and use `npm run preview:server` to verify these responses locally after building. Ordinary Vite
`dev` and `preview` do not serve the sitemap.

Private account, admin, moderation, report, draft, and deleted-content URLs are intentionally excluded.

## Terminology

| English | Norwegian Bokmål |
| --- | --- |
| Hike / Hikes | Tur / Turer |
| Summit | Topp |
| Trailhead | Startpunkt |
| Elevation | Høyde |
| Elevation gain | Høydemeter |
| Difficulty | Vanskelighetsgrad |
| Duration | Varighet |
| Distance | Distanse |
| Route description | Turbeskrivelse |
| Map | Kart |
| Weather | Vær |
| Conditions | Forhold |
| Check-in | Innsjekking |
| Points | Poeng |
| Leaderboard | Toppliste |
| Profile | Profil |
| Account | Konto |
| Reply | Svar |
| Report | Rapporter |
| Helpful | Nyttig |
| Safety | Sikkerhet |
| Privacy Policy | Personvernerklæring |
| Terms of Service | Bruksvilkår |

Use context-sensitive Norwegian where a direct translation sounds unnatural.

## Release checks

- Test direct loads and refreshes on `/`, `/en/`, `/map`, and `/en/map` routes.
- Run `npm run verify:localization` to catch mismatched dictionaries and unresolved static translation keys.
- Test the language switcher on a guide, Community, legal pages, and account pages.
- Verify `<html lang>` is `nb` at root and `en` under `/en/`.
- Verify localized canonicals, `hreflang`, metadata, breadcrumbs, and structured data.
- Confirm authentication, profiles, check-ins, points, leaderboard, comments, and Community records are shared across both languages.
- Confirm user-generated text has not been translated.
- Review Norwegian legal translations with a qualified Norwegian privacy/legal professional before publication.
