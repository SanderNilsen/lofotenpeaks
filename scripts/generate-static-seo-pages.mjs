import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { loadEnv } from 'vite';

const SITE_NAME = 'Lofoten Peaks';
const SITE_URL = 'https://lofotenpeaks.no';
const DEFAULT_IMAGE = `${SITE_URL}/images/homebanner.jpg`;
const SEO_BLOCK_PATTERN = /<!-- SEO_METADATA_START -->[\s\S]*?<!-- SEO_METADATA_END -->/;
const GUIDE_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DIST_ROOT = resolve('dist');
const SEO_ROOT = resolve(DIST_ROOT, '_seo');

const FALLBACK_GUIDES = [
  ['festvagtind', 'Festvågtind'],
  ['floya-djevelporten', 'Fløya / Djevelporten'],
  ['glomtinden', 'Glomtinden'],
  ['himmeltindan', 'Himmeltindan'],
  ['hoven-gimsoya', 'Hoven'],
  ['justadtinden', 'Justadtinden'],
  ['mannen', 'Mannen'],
  ['munken', 'Munken'],
  ['offersoykammen', 'Offersøykammen'],
  ['reinebringen', 'Reinebringen'],
  ['ryten-kvalvika', 'Ryten / Kvalvika'],
  ['tjeldbergtind', 'Tjeldbergtinden'],
  ['vagakallen', 'Vågakallen'],
].map(([mountain_slug, mountain_name]) => ({ mountain_slug, mountain_name }));

const CORE_PAGES = {
  nb: [
    {
      path: '/',
      title: 'Turguider for Lofoten',
      description:
        'Finn praktiske turguider for Lofoten med rutekart, bilder, fjellvær, tydelig vanskelighetsgrad og sikkerhetsinformasjon.',
      imageAlt: 'Fjellpanorama i Lofoten',
      imageWidth: 1512,
      imageHeight: 509,
    },
    {
      path: '/mountains',
      title: 'Fjellturer i Lofoten',
      description: 'Finn og sammenlign fjellturer i Lofoten etter vanskelighetsgrad, område, lengde og høydemeter.',
      imageAlt: 'Fjellturer i Lofoten',
    },
    {
      path: '/map',
      title: 'Kart over fjellturer i Lofoten',
      description: 'Utforsk turguider fra Lofoten Peaks på kart og åpne praktisk ruteinformasjon for hvert fjell.',
      imageAlt: 'Kart over fjellturer i Lofoten',
    },
    {
      path: '/leaderboard',
      title: 'Toppliste for fjellturer',
      description: 'Se godkjente toppinnsjekkinger, unike topper i Lofoten og poeng samlet av turfellesskapet.',
      imageAlt: 'Fjellpanorama i Lofoten',
    },
    {
      path: '/community',
      title: 'Fellesskapet i Lofoten Peaks',
      description: 'Del turopplevelser, still spørsmål om ruter og planlegg turer i Lofoten sammen med andre.',
      imageAlt: 'Fjellpanorama i Lofoten',
    },
    {
      path: '/community/guidelines',
      title: 'Retningslinjer for fellesskapet',
      description: 'Retningslinjer for respektfulle og nyttige samtaler om fjellturer i Lofoten Peaks.',
      imageAlt: 'Fjellpanorama i Lofoten',
    },
    {
      path: '/privacy',
      title: 'Personvernerklæring',
      description: 'Les hvordan Lofoten Peaks behandler personopplysninger og bruker nødvendige nettleserteknologier.',
      imageAlt: 'Fjellpanorama i Lofoten',
    },
    {
      path: '/terms',
      title: 'Bruksvilkår',
      description: 'Les bruksvilkårene og sikkerhetsinformasjonen for Lofoten Peaks.',
      imageAlt: 'Fjellpanorama i Lofoten',
    },
  ],
  en: [
    {
      path: '/',
      title: 'Lofoten Hiking Guides',
      description:
        'Find practical Lofoten hiking guides with route maps, photos, mountain weather, clear difficulty information, and safety notes.',
      imageAlt: 'Lofoten mountain panorama',
      imageWidth: 1512,
      imageHeight: 509,
    },
    {
      path: '/mountains',
      title: 'Lofoten Hikes',
      description: 'Find and compare Lofoten hikes by difficulty, area, distance, and elevation gain.',
      imageAlt: 'Mountain hikes in Lofoten',
    },
    {
      path: '/map',
      title: 'Map of Lofoten Hikes',
      description: 'Explore Lofoten Peaks hiking guides on a map and open practical route information for each mountain.',
      imageAlt: 'Map of Lofoten hikes',
    },
    {
      path: '/leaderboard',
      title: 'Hiking leaderboard',
      description: 'See approved summit check-ins, unique Lofoten summits, and points earned by the hiking community.',
      imageAlt: 'Lofoten mountain panorama',
    },
    {
      path: '/community',
      title: 'Lofoten Community',
      description: 'Share hiking experiences, ask route questions, and plan Lofoten trips with other hikers.',
      imageAlt: 'Lofoten mountain panorama',
    },
    {
      path: '/community/guidelines',
      title: 'Community Guidelines',
      description: 'Guidelines for respectful and useful hiking discussions on Lofoten Peaks.',
      imageAlt: 'Lofoten mountain panorama',
    },
    {
      path: '/privacy',
      title: 'Privacy Policy',
      description: 'Learn how Lofoten Peaks processes personal data and uses necessary browser technologies.',
      imageAlt: 'Lofoten mountain panorama',
    },
    {
      path: '/terms',
      title: 'Terms of Service',
      description: 'Read the terms of service and hiking safety information for Lofoten Peaks.',
      imageAlt: 'Lofoten mountain panorama',
    },
  ],
};

function isSafeGuideSlug(value) {
  return typeof value === 'string' && value.length <= 80 && GUIDE_SLUG_PATTERN.test(value);
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function absoluteUrl(value) {
  if (!value) {
    return DEFAULT_IMAGE;
  }

  try {
    return new URL(value, SITE_URL).href;
  } catch {
    return DEFAULT_IMAGE;
  }
}

function localizedPath(path, locale) {
  if (locale === 'en') {
    return path === '/' ? '/en/' : `/en${path}`;
  }

  return path;
}

function fullTitle(title) {
  return title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
}

function createStructuredData(page, locale) {
  const path = localizedPath(page.path, locale);
  const canonicalUrl = `${SITE_URL}${path}`;
  const pageTitle = fullTitle(page.title);
  const websiteId = `${SITE_URL}/#website`;
  const graph = [
    {
      '@type': 'WebSite',
      '@id': websiteId,
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      inLanguage: ['nb-NO', 'en-US'],
    },
    {
      '@type': 'WebPage',
      '@id': `${canonicalUrl}#webpage`,
      url: canonicalUrl,
      name: pageTitle,
      description: page.description,
      inLanguage: locale === 'nb' ? 'nb-NO' : 'en-US',
      isPartOf: { '@id': websiteId },
      primaryImageOfPage: {
        '@type': 'ImageObject',
        url: absoluteUrl(page.image),
        caption: page.imageAlt,
      },
    },
  ];

  if (page.guideName) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: locale === 'nb' ? 'Forside' : 'Home',
          item: `${SITE_URL}${localizedPath('/', locale)}`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: locale === 'nb' ? 'Turer' : 'Hikes',
          item: `${SITE_URL}${localizedPath('/mountains', locale)}`,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: page.guideName,
          item: canonicalUrl,
        },
      ],
    });
  }

  return { '@context': 'https://schema.org', '@graph': graph };
}

function createSeoBlock(page, locale) {
  const canonicalPath = localizedPath(page.path, locale);
  const canonicalUrl = `${SITE_URL}${canonicalPath}`;
  const norwegianUrl = `${SITE_URL}${localizedPath(page.path, 'nb')}`;
  const englishUrl = `${SITE_URL}${localizedPath(page.path, 'en')}`;
  const title = fullTitle(page.title);
  const image = absoluteUrl(page.image);
  const structuredData = JSON.stringify(createStructuredData(page, locale)).replaceAll('<', '\\u003c');
  const imageDimensions = page.imageWidth && page.imageHeight
    ? `\n    <meta property="og:image:width" content="${page.imageWidth}" />\n    <meta property="og:image:height" content="${page.imageHeight}" />`
    : '';

  return `<!-- SEO_METADATA_START -->
    <meta name="description" content="${escapeHtml(page.description)}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
    <link rel="alternate" hreflang="nb" href="${escapeHtml(norwegianUrl)}" />
    <link rel="alternate" hreflang="en" href="${escapeHtml(englishUrl)}" />
    <link rel="alternate" hreflang="x-default" href="${escapeHtml(norwegianUrl)}" />
    <meta property="og:site_name" content="${SITE_NAME}" />
    <meta property="og:type" content="${page.type ?? 'website'}" />
    <meta property="og:locale" content="${locale === 'nb' ? 'nb_NO' : 'en_US'}" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(page.description)}" />
    <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
    <meta property="og:image" content="${escapeHtml(image)}" />
    <meta property="og:image:secure_url" content="${escapeHtml(image)}" />${imageDimensions}
    <meta property="og:image:alt" content="${escapeHtml(page.imageAlt)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(page.description)}" />
    <meta name="twitter:image" content="${escapeHtml(image)}" />
    <meta name="twitter:image:alt" content="${escapeHtml(page.imageAlt)}" />
    <title>${escapeHtml(title)}</title>
    <script id="lofoten-peaks-structured-data" type="application/ld+json">${structuredData}</script>
    <!-- SEO_METADATA_END -->`;
}

async function fetchRestRows(supabaseUrl, anonKey, table, params) {
  const url = new URL(`/rest/v1/${table}`, supabaseUrl);
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
  const response = await fetch(url, {
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${anonKey}`,
    },
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw new Error(`${table} returned ${response.status}`);
  }

  return response.json();
}

async function getPublishedGuides() {
  const env = loadEnv('', process.cwd(), '');
  const supabaseUrl = env.VITE_SUPABASE_URL;
  const anonKey = env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !anonKey) {
    console.warn('Static SEO: Supabase environment variables are unavailable; using known guide names.');
    return { guides: FALLBACK_GUIDES, mountainTranslations: [], trailTranslations: [] };
  }

  try {
    const guides = await fetchRestRows(supabaseUrl, anonKey, 'mountain_guides', {
      select:
        'mountain_id,mountain_slug,mountain_name,mountain_summary,trail_id,trail_summary,hero_image_path',
      order: 'mountain_slug.asc',
    });
    let mountainTranslations = [];
    let trailTranslations = [];

    try {
      [mountainTranslations, trailTranslations] = await Promise.all([
        fetchRestRows(supabaseUrl, anonKey, 'mountain_translations', {
          select: 'mountain_id,summary,seo_title,seo_description',
          locale: 'eq.nb',
        }),
        fetchRestRows(supabaseUrl, anonKey, 'trail_translations', {
          select: 'trail_id,summary,seo_title,seo_description',
          locale: 'eq.nb',
        }),
      ]);
    } catch (error) {
      console.warn(`Static SEO: localized guide metadata is unavailable (${error.message}); using Norwegian fallbacks.`);
    }

    const safeGuides = guides.filter((guide) => isSafeGuideSlug(guide.mountain_slug));

    if (safeGuides.length !== guides.length) {
      console.warn('Static SEO: ignored one or more invalid guide slugs returned by the content API.');
    }

    return {
      guides: safeGuides.length > 0 ? safeGuides : FALLBACK_GUIDES,
      mountainTranslations,
      trailTranslations,
    };
  } catch (error) {
    console.warn(`Static SEO: ${error.message}; using known guide names.`);
    return { guides: FALLBACK_GUIDES, mountainTranslations: [], trailTranslations: [] };
  }
}

function createGuidePages(data, locale) {
  const mountainTranslations = new Map(data.mountainTranslations.map((row) => [row.mountain_id, row]));
  const trailTranslations = new Map(data.trailTranslations.map((row) => [row.trail_id, row]));
  const uniqueGuides = new Map();

  data.guides.forEach((guide) => {
    if (!uniqueGuides.has(guide.mountain_slug)) {
      uniqueGuides.set(guide.mountain_slug, guide);
    }
  });

  return [...uniqueGuides.values()].map((guide) => {
    const mountainTranslation = mountainTranslations.get(guide.mountain_id);
    const trailTranslation = trailTranslations.get(guide.trail_id);
    const name = guide.mountain_name;
    const norwegianTitle = trailTranslation?.seo_title || mountainTranslation?.seo_title;
    const norwegianDescription =
      trailTranslation?.seo_description ||
      mountainTranslation?.seo_description ||
      trailTranslation?.summary ||
      mountainTranslation?.summary;
    const englishDescription = guide.trail_summary || guide.mountain_summary;

    return {
      path: `/mountains/${guide.mountain_slug}`,
      title: locale === 'nb' ? norwegianTitle || `${name}: turguide i Lofoten` : `${name} Hiking Guide`,
      description:
        locale === 'nb'
          ? norwegianDescription ||
            `Turguide til ${name} i Lofoten med rutekart, bilder, vær, vanskelighetsgrad og praktisk sikkerhetsinformasjon.`
          : englishDescription ||
            `Hiking guide to ${name} in Lofoten with a route map, photos, weather, difficulty, and practical safety information.`,
      image: guide.hero_image_path || DEFAULT_IMAGE,
      imageAlt: locale === 'nb' ? `${name} i Lofoten` : `${name} hiking route in Lofoten`,
      type: 'article',
      guideName: name,
    };
  });
}

function outputPathFor(pagePath, locale) {
  const path = localizedPath(pagePath, locale);

  if (path === '/') {
    return resolve(DIST_ROOT, 'index.html');
  }

  if (path === '/en/') {
    return resolve(DIST_ROOT, 'en/index.html');
  }

  const outputPath = resolve(SEO_ROOT, `${path.replace(/^\//, '').replace(/\/$/, '')}.html`);

  if (!outputPath.startsWith(`${SEO_ROOT}${sep}`)) {
    throw new Error('Static SEO: refused to write outside the SEO output directory.');
  }

  return outputPath;
}

async function writePage(template, page, locale) {
  const outputPath = outputPathFor(page.path, locale);
  const html = template
    .replace('<html lang="nb">', `<html lang="${locale}">`)
    .replace(SEO_BLOCK_PATTERN, createSeoBlock(page, locale));

  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, html, 'utf8');
}

const template = await readFile(resolve(DIST_ROOT, 'index.html'), 'utf8');
if (!SEO_BLOCK_PATTERN.test(template)) {
  throw new Error('Static SEO: metadata markers were not found in dist/index.html.');
}

const guideData = await getPublishedGuides();
let pageCount = 0;

for (const locale of ['nb', 'en']) {
  const pages = [...CORE_PAGES[locale], ...createGuidePages(guideData, locale)];
  for (const page of pages) {
    await writePage(template, page, locale);
    pageCount += 1;
  }
}

console.log(`Static SEO: wrote ${pageCount} localized HTML shells.`);
