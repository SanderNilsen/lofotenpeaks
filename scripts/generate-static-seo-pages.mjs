import { createServer } from 'vite';
import { nb } from '../src/i18n/nb.js';
import { en } from '../src/i18n/en.js';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';

const SITE_NAME = 'Lofoten Peaks';
const SITE_URL = 'https://lofotenpeaks.no';
const DEFAULT_IMAGE = `${SITE_URL}/images/homebanner.jpg`;
const SEO_BLOCK_PATTERN = /<!-- SEO_METADATA_START -->[\s\S]*?<!-- SEO_METADATA_END -->/;
const DIST_ROOT = resolve('dist');
const SEO_ROOT = resolve(DIST_ROOT, '_seo');

const CORE_PAGES = {
  nb: [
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

async function writePage(template, page, locale, render) {
  const { markup, styles } = render(page.path, locale, locale === 'nb' ? nb : en);
  const switched = markup.replaceAll('href="/en#', 'href="/en/#').replaceAll('href="/en"', 'href="/en/"').replaceAll('href="/" lang="nb"', `href="${page.path}" lang="nb"`)
    .replaceAll('href="/en/" lang="en"', `href="/en${page.path}" lang="en"`);
  const outputPath = outputPathFor(page.path, locale);
  const html = template
    .replace('<html lang="nb">', `<html lang="${locale}">`)
    .replace(SEO_BLOCK_PATTERN, createSeoBlock(page, locale))
    .replace('</head>', () => styles + '</head>')
    .replace('<div id="root"></div>', () => `<div id="root">${switched}</div>`);

  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, html, 'utf8');
}

const template = await readFile(resolve(DIST_ROOT, 'index.html'), 'utf8');
if (!SEO_BLOCK_PATTERN.test(template)) {
  throw new Error('Static SEO: metadata markers were not found in dist/index.html.');
}

const vite = await createServer({ ssr: { noExternal: ['styled-components'] }, server: { middlewareMode: true, ws: false, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
try {
  const { staticContent } = await vite.ssrLoadModule('/scripts/static-content.jsx');
  for (const locale of ['nb', 'en']) {
    for (const page of CORE_PAGES[locale]) await writePage(template, page, locale, staticContent);
  }
  // The shared SPA template is only served directly for non-indexable routes.
  await writeFile(resolve(DIST_ROOT, 'index.html'), template.replace(SEO_BLOCK_PATTERN,
    '<!-- SEO_METADATA_START --><title>Lofoten Peaks</title><meta name="robots" content="noindex"><!-- SEO_METADATA_END -->'));
} finally {
  await vite.close();
}
