export const GUIDE_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isSafeGuideSlug(value) {
  return typeof value === 'string' && value.length <= 80 && GUIDE_SLUG_PATTERN.test(value);
}

export function getGuidePath(slug) {
  return isSafeGuideSlug(slug) ? `/mountains/${encodeURIComponent(slug)}` : '/mountains';
}

export function getSafeHttpUrl(value, maxLength = 2048) {
  const candidate = String(value ?? '').trim();

  if (!candidate || candidate.length > maxLength) {
    return '';
  }

  try {
    const url = new URL(candidate);

    if (!['http:', 'https:'].includes(url.protocol) || !url.hostname || url.username || url.password) {
      return '';
    }

    return url.href;
  } catch {
    return '';
  }
}
