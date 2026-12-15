import { useEffect } from 'react';
import { getLocalizedPath } from '../../i18n/config.js';
import { useI18n } from '../../i18n/I18nProvider.jsx';

const siteName = 'Lofoten Peaks';
const defaultImage = '/images/homebanner.jpg';

function getAbsoluteUrl(path) {
  return new URL(path, 'https://lofotenpeaks.no').href;
}

function setMeta(selector, attributes) {
  let element = document.head.querySelector(selector);

  if (!element) {
    element = document.createElement('meta');
    document.head.appendChild(element);
  }

  Object.entries(attributes).forEach(([key, value]) => {
    element.setAttribute(key, value);
  });
}

function setCanonical(url) {
  let element = document.head.querySelector('link[rel="canonical"]');

  if (!element) {
    element = document.createElement('link');
    element.setAttribute('rel', 'canonical');
    document.head.appendChild(element);
  }

  element.setAttribute('href', url);
}

function setAlternate(hreflang, url) {
  let element = document.head.querySelector(`link[rel="alternate"][hreflang="${hreflang}"]`);

  if (!element) {
    element = document.createElement('link');
    element.rel = 'alternate';
    element.hreflang = hreflang;
    document.head.appendChild(element);
  }

  element.href = url;
}

function removeAlternates() {
  document.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach((element) => element.remove());
}

function setStructuredData(serializedData) {
  const scriptId = 'lofoten-peaks-structured-data';
  let element = document.getElementById(scriptId);

  if (!serializedData) {
    element?.remove();
    return;
  }

  if (!element) {
    element = document.createElement('script');
    element.id = scriptId;
    element.type = 'application/ld+json';
    document.head.appendChild(element);
  }

  element.textContent = serializedData;
}

export function Seo({
  title,
  description,
  image = defaultImage,
  imageAlt,
  type = 'website',
  canonicalPath,
  structuredData,
  noIndex = false,
  sharedAcrossLocales = false,
}) {
  const { locale, t } = useI18n();
  const resolvedDescription = description ?? t('seo.defaultDescription');
  const resolvedImageAlt = imageAlt ?? t('seo.defaultImageAlt');
  const serializedStructuredData = structuredData ? JSON.stringify(structuredData) : '';

  useEffect(() => {
    const fullTitle = title ? (title.includes(siteName) ? title : `${title} | ${siteName}`) : siteName;
    const absoluteImage = getAbsoluteUrl(image);
    const unprefixedCanonicalPath = canonicalPath ?? window.location.pathname;
    const canonicalUrl = getAbsoluteUrl(
      sharedAcrossLocales ? getLocalizedPath(unprefixedCanonicalPath, 'nb') : getLocalizedPath(unprefixedCanonicalPath, locale),
    );

    document.title = fullTitle;
    setCanonical(canonicalUrl);
    removeAlternates();
    if (!sharedAcrossLocales && !noIndex) {
      setAlternate('nb', getAbsoluteUrl(getLocalizedPath(unprefixedCanonicalPath, 'nb')));
      setAlternate('en', getAbsoluteUrl(getLocalizedPath(unprefixedCanonicalPath, 'en')));
      setAlternate('x-default', getAbsoluteUrl(getLocalizedPath(unprefixedCanonicalPath, 'nb')));
    }
    setStructuredData(serializedStructuredData || (!noIndex ? JSON.stringify({
      '@context': 'https://schema.org', '@type': 'WebPage', name: fullTitle,
      description: resolvedDescription, inLanguage: locale, url: canonicalUrl,
    }) : ''));
    setMeta('meta[name="description"]', { name: 'description', content: resolvedDescription });
    setMeta('meta[name="robots"]', {
      name: 'robots',
      content: noIndex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large',
    });
    setMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: siteName });
    setMeta('meta[property="og:type"]', { property: 'og:type', content: type });
    setMeta('meta[property="og:locale"]', { property: 'og:locale', content: locale === 'nb' ? 'nb_NO' : 'en_US' });
    setMeta('meta[property="og:title"]', { property: 'og:title', content: fullTitle });
    setMeta('meta[property="og:description"]', { property: 'og:description', content: resolvedDescription });
    setMeta('meta[property="og:image"]', { property: 'og:image', content: absoluteImage });
    setMeta('meta[property="og:image:secure_url"]', { property: 'og:image:secure_url', content: absoluteImage });
    setMeta('meta[property="og:image:alt"]', { property: 'og:image:alt', content: resolvedImageAlt });
    setMeta('meta[property="og:url"]', { property: 'og:url', content: canonicalUrl });
    setMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' });
    setMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: fullTitle });
    setMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: resolvedDescription });
    setMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: absoluteImage });
    setMeta('meta[name="twitter:image:alt"]', { name: 'twitter:image:alt', content: resolvedImageAlt });
  }, [canonicalPath, image, locale, noIndex, resolvedDescription, resolvedImageAlt, serializedStructuredData, sharedAcrossLocales, title, type]);

  return null;
}
