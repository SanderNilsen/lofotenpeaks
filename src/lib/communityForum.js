export const COMMUNITY_CATEGORIES = Object.freeze([
  { id: 'hikes-conditions' },
  { id: 'gear-equipment' },
  { id: 'trip-planning' },
]);

export const COMMUNITY_SORT_OPTIONS = Object.freeze([
  { value: 'recent' },
  { value: 'most_discussed' },
  { value: 'most_helpful' },
]);

export const COMMUNITY_REPORT_REASONS = Object.freeze([
  { value: 'spam' },
  { value: 'harassment' },
  { value: 'dangerous' },
  { value: 'privacy' },
  { value: 'illegal' },
  { value: 'off_topic' },
  { value: 'copyright' },
  { value: 'other' },
]);

const knownCategoryIds = new Set(COMMUNITY_CATEGORIES.map(({ id }) => id));

export function localizeCommunityCategory(category, t) {
  if (!knownCategoryIds.has(category.id)) {
    return category;
  }

  return {
    ...category,
    name: t(`community.categories.${category.id}.name`),
    description: t(`community.categories.${category.id}.description`),
  };
}

export const COMMUNITY_LIMITS = Object.freeze({
  titleMin: 8,
  titleMax: 140,
  discussionMin: 20,
  discussionMax: 6000,
  replyMin: 2,
  replyMax: 3000,
  reportMax: 500,
  searchMax: 100,
});

/**
 * @typedef {Object} CommunityDiscussion
 * @property {string} id
 * @property {string} title
 * @property {string} body
 * @property {string} categoryId
 * @property {string} categoryName
 * @property {string | null} mountainId
 * @property {string | null} mountainName
 * @property {string | null} mountainSlug
 * @property {string} authorName
 * @property {string | null} authorAvatarUrl
 * @property {number} replyCount
 * @property {number} helpfulCount
 */

export function formatCommunityDate(value, locale = 'en-US', { includeTime = false } = {}) {
  if (!value) {
    return '';
  }

  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(includeTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(new Date(value));
}

export function getCommunityMutationError(error, fallback, t) {
  const message = error?.message ?? '';

  if (message.includes('Accept the current Terms')) {
    return t?.('community.errors.terms') ?? fallback;
  }

  if (message.includes('already posted') || message.includes('already reported') || message.includes('wait')) {
    return t?.('community.errors.rateLimit') ?? fallback;
  }

  return fallback;
}
