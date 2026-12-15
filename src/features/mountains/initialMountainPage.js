import { getPublicGuideContent } from '../../lib/supabase/api.js';

const element = typeof document === 'undefined' ? null : document.getElementById('mountain-page-data');
let initialPage = null;
try {
  initialPage = element ? JSON.parse(element.textContent) : null;
} catch {
  // A normal Vite SPA navigation can fetch public content as before.
}
element?.remove();

export function getInitialMountainPage(slug, locale, t) {
  if (!initialPage || (initialPage.slug ?? undefined) !== slug || initialPage.locale !== locale) return null;
  return {
    hasDirectory: Array.isArray(initialPage.directory),
    ...getPublicGuideContent([...initialPage.rows, ...(initialPage.directory ?? [])], initialPage.translations, locale),
    isLoading: false,
    error: initialPage.status === 503 ? t('errors.guidesUnavailable') : null,
    status: initialPage.status,
    slug,
    locale,
  };
}

export function discardInitialMountainPage() {
  initialPage = null;
}
