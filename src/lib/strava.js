/**
 * @typedef {Object} StravaConnection
 * @property {boolean} connected
 * @property {number | null} athleteId
 * @property {string | null} athleteName
 * @property {string[]} scopes
 * @property {string | null} lastSyncedAt
 * @property {string | null} connectedAt
 */

/**
 * @typedef {Object} StravaCheckInSuggestion
 * @property {string} id
 * @property {string} mountainId
 * @property {string | null} trailId
 * @property {string} activityStartedAt
 * @property {number} minimumDistanceMeters
 * @property {'pending' | 'confirmed' | 'dismissed' | 'invalid'} status
 * @property {{name: string, slug: string} | null} mountain
 * @property {{activityName: string, activityType: string} | null} activity
 */

export const STRAVA_SYNC_WINDOW_DAYS = 30;
