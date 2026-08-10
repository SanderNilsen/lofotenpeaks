export const DEFAULT_LOCALE = 'nb';
export const ENGLISH_LOCALE = 'en';
export const SUPPORTED_LOCALES = Object.freeze([DEFAULT_LOCALE, ENGLISH_LOCALE]);

export const LOCALE_TAGS = Object.freeze({
  nb: 'nb-NO',
  en: 'en-US',
});

export function getLocaleFromPathname(pathname = '/') {
  return pathname === '/en' || pathname.startsWith('/en/') ? ENGLISH_LOCALE : DEFAULT_LOCALE;
}

export function stripLocalePrefix(pathname = '/') {
  if (pathname === '/en') {
    return '/';
  }

  if (pathname.startsWith('/en/')) {
    return pathname.slice(3) || '/';
  }

  return pathname || '/';
}

export function getLocalizedPath(pathname = '/', locale = DEFAULT_LOCALE) {
  const unprefixedPath = stripLocalePrefix(pathname);

  if (locale === ENGLISH_LOCALE) {
    return unprefixedPath === '/' ? '/en/' : `/en${unprefixedPath}`;
  }

  return unprefixedPath;
}

export function getLanguageSwitchHref(locale) {
  if (typeof window === 'undefined') {
    return getLocalizedPath('/', locale);
  }

  return `${getLocalizedPath(window.location.pathname, locale)}${window.location.search}${window.location.hash}`;
}
