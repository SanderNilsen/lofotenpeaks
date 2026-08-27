import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { loadEnv } from 'vite';

const SITE_URL = 'https://lofotenpeaks.no';
const GUIDE_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CORE_PATHS = [
  '/',
  '/mountains',
  '/map',
  '/leaderboard',
  '/community',
  '/community/guidelines',
  '/privacy',
  '/terms',
];
const FALLBACK_MOUNTAIN_SLUGS = [
  'festvagtind',
  'floya-djevelporten',
  'glomtinden',
  'himmeltindan',
  'hoven-gimsoya',
  'justadtinden',
  'mannen',
  'munken',
  'offersoykammen',
  'reinebringen',
  'ryten-kvalvika',
  'tjeldbergtind',
  'vagakallen',
];

function localizedUrl(path, locale) {
  if (locale === 'en') {
    return `${SITE_URL}/en${path === '/' ? '/' : path}`;
  }

  return `${SITE_URL}${path}`;
}

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function isSafeGuideSlug(value) {
  return typeof value === 'string' && value.length <= 80 && GUIDE_SLUG_PATTERN.test(value);
}

function sitemapEntry(path, locale) {
  const url = localizedUrl(path, locale);
  const norwegianUrl = localizedUrl(path, 'nb');
  const englishUrl = localizedUrl(path, 'en');

  return `  <url>
    <loc>${escapeXml(url)}</loc>
    <xhtml:link rel="alternate" hreflang="nb" href="${escapeXml(norwegianUrl)}" />
    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(englishUrl)}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(norwegianUrl)}" />
  </url>`;
}

async function getPublishedMountainSlugs() {
  const env = loadEnv('', process.cwd(), '');
  const supabaseUrl = env.VITE_SUPABASE_URL;
  const anonKey = env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !anonKey) {
    console.warn('Sitemap: Supabase environment variables are unavailable; using known mountain slugs.');
    return FALLBACK_MOUNTAIN_SLUGS;
  }

  try {
    const response = await fetch(
      `${supabaseUrl}/rest/v1/mountain_guides?select=mountain_slug&order=mountain_slug.asc`,
      {
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${anonKey}`,
        },
        signal: AbortSignal.timeout(5000),
      },
    );

    if (!response.ok) {
      throw new Error(`Supabase returned ${response.status}`);
    }

    const rows = await response.json();
    const receivedSlugs = rows.map((row) => row.mountain_slug).filter(Boolean);
    const slugs = [...new Set(receivedSlugs.filter(isSafeGuideSlug))].sort();

    if (receivedSlugs.some((slug) => !isSafeGuideSlug(slug))) {
      console.warn('Sitemap: ignored one or more invalid guide slugs returned by the content API.');
    }

    return slugs.length > 0 ? slugs : FALLBACK_MOUNTAIN_SLUGS;
  } catch (error) {
    console.warn(`Sitemap: ${error.message}; using known mountain slugs.`);
    return FALLBACK_MOUNTAIN_SLUGS;
  }
}

const mountainSlugs = await getPublishedMountainSlugs();
const publicPaths = [
  ...CORE_PATHS,
  ...mountainSlugs.map((slug) => `/mountains/${slug}`),
];
const entries = publicPaths.flatMap((path) => [sitemapEntry(path, 'nb'), sitemapEntry(path, 'en')]);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join('\n')}
</urlset>
`;

await writeFile(resolve('public/sitemap.xml'), sitemap, 'utf8');
console.log(`Sitemap: wrote ${entries.length} localized URLs for ${mountainSlugs.length} published guides.`);
