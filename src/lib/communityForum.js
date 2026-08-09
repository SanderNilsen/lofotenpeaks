export const COMMUNITY_CATEGORIES = Object.freeze([
  {
    id: 'hikes-conditions',
    name: 'Hikes & Conditions',
    description: 'Share recent hiking experiences, ask route questions, and discuss trail conditions in Lofoten.',
  },
  {
    id: 'gear-equipment',
    name: 'Gear & Equipment',
    description: 'Discuss hiking equipment, clothing, navigation tools, and gear for exploring Lofoten.',
  },
  {
    id: 'trip-planning',
    name: 'Trip Planning',
    description: 'Ask for advice and share ideas when planning a trip to Lofoten.',
  },
]);

export const COMMUNITY_SORT_OPTIONS = Object.freeze([
  { value: 'recent', label: 'Recent' },
  { value: 'most_discussed', label: 'Most discussed' },
  { value: 'most_helpful', label: 'Most helpful' },
]);

export const COMMUNITY_REPORT_REASONS = Object.freeze([
  { value: 'spam', label: 'Spam' },
  { value: 'harassment', label: 'Harassment or abusive behaviour' },
  { value: 'dangerous', label: 'Dangerous or misleading hiking information' },
  { value: 'privacy', label: 'Personal information' },
  { value: 'illegal', label: 'Illegal content' },
  { value: 'off_topic', label: 'Off-topic' },
  { value: 'copyright', label: 'Copyright infringement' },
  { value: 'other', label: 'Other' },
]);

export const COMMUNITY_LIMITS = Object.freeze({
  titleMin: 8,
  titleMax: 140,
  discussionMin: 20,
  discussionMax: 6000,
  replyMin: 2,
  replyMax: 3000,
  reportMax: 500,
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

export function formatCommunityDate(value, { includeTime = false } = {}) {
  if (!value) {
    return '';
  }

  return new Intl.DateTimeFormat('en', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(includeTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(new Date(value));
}

export function getCommunityMutationError(error, fallback) {
  const message = error?.message ?? '';

  if (message.includes('Accept the current Terms')) {
    return 'Review and accept the current Terms in Profile settings before contributing.';
  }

  if (message.includes('already posted') || message.includes('already reported') || message.includes('wait')) {
    return message;
  }

  if (message.includes('length') || message.includes('between') || message.includes('at most')) {
    return message;
  }

  return fallback;
}

