import type { SupabaseClient } from 'npm:@supabase/supabase-js@2.109.0';
import { requiredEnvironment } from './supabase.ts';

export const STRAVA_TOKEN_URL = 'https://www.strava.com/oauth/token';
export const STRAVA_API_URL = 'https://www.strava.com/api/v3';
export const STRAVA_REVOKE_URL = 'https://www.strava.com/oauth/revoke';
export const STRAVA_ELIGIBLE_ACTIVITY_TYPES = new Set(['Hike', 'TrailRun', 'Run', 'Walk']);

export type StravaConnectionToken = {
  access_token: string;
  refresh_token: string;
  token_expires_at: string;
};

type RefreshedToken = {
  access_token: string;
  refresh_token: string;
  expires_at: number;
};

export function tokenNeedsRefresh(
  expiresAt: string | number | Date,
  nowMilliseconds = Date.now(),
  leewaySeconds = 3600,
) {
  const expirationMilliseconds =
    typeof expiresAt === 'number'
      ? expiresAt * 1000
      : expiresAt instanceof Date
        ? expiresAt.getTime()
        : new Date(expiresAt).getTime();

  return !Number.isFinite(expirationMilliseconds) || expirationMilliseconds <= nowMilliseconds + leewaySeconds * 1000;
}

async function parseStravaResponse(response: Response) {
  const body = await response.json().catch(() => null);

  if (response.status === 429) {
    throw new Error('Strava rate limit reached. Try syncing again later.');
  }

  if (response.status === 401) {
    throw new Error('Strava authorization is no longer valid. Disconnect and reconnect Strava.');
  }

  if (!response.ok) {
    throw new Error('Strava could not complete the request. Try again later.');
  }

  return body;
}

export async function refreshStravaToken(
  refreshToken: string,
  fetchImplementation: typeof fetch = fetch,
  credentials = {
    clientId: requiredEnvironment('STRAVA_CLIENT_ID'),
    clientSecret: requiredEnvironment('STRAVA_CLIENT_SECRET'),
  },
): Promise<RefreshedToken> {
  const response = await fetchImplementation(STRAVA_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: credentials.clientId,
      client_secret: credentials.clientSecret,
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    }),
  });
  const body = await parseStravaResponse(response);

  if (!body?.access_token || !body?.refresh_token || !body?.expires_at) {
    throw new Error('Strava returned an incomplete token response. Reconnect Strava.');
  }

  return body as RefreshedToken;
}

export async function getUsableStravaAccessToken(
  admin: SupabaseClient,
  userId: string,
  fetchImplementation: typeof fetch = fetch,
) {
  const { data: connection, error } = await admin
    .from('strava_connections')
    .select('access_token, refresh_token, token_expires_at')
    .eq('user_id', userId)
    .maybeSingle<StravaConnectionToken>();

  if (error) {
    throw new Error('The Strava connection could not be loaded.');
  }

  if (!connection) {
    throw new Error('Connect Strava before syncing activities.');
  }

  if (!tokenNeedsRefresh(connection.token_expires_at)) {
    return connection.access_token;
  }

  const refreshed = await refreshStravaToken(connection.refresh_token, fetchImplementation);
  const { error: updateError } = await admin
    .from('strava_connections')
    .update({
      access_token: refreshed.access_token,
      refresh_token: refreshed.refresh_token,
      token_expires_at: new Date(refreshed.expires_at * 1000).toISOString(),
    })
    .eq('user_id', userId);

  if (updateError) {
    throw new Error('The refreshed Strava connection could not be saved.');
  }

  return refreshed.access_token;
}

export async function fetchStravaJson(
  path: string,
  accessToken: string,
  fetchImplementation: typeof fetch = fetch,
) {
  const response = await fetchImplementation(`${STRAVA_API_URL}${path}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  return parseStravaResponse(response);
}

export function normalizedLatLngCoordinates(streamResponse: unknown) {
  const response = streamResponse as { latlng?: { data?: unknown[] } } | null;
  const points = response?.latlng?.data;

  if (!Array.isArray(points)) {
    return [];
  }

  return points
    .filter((point): point is [number, number] => {
      if (!Array.isArray(point) || point.length < 2) {
        return false;
      }

      const [latitude, longitude] = point;
      return (
        Number.isFinite(latitude) &&
        Number.isFinite(longitude) &&
        latitude >= -90 &&
        latitude <= 90 &&
        longitude >= -180 &&
        longitude <= 180
      );
    })
    .map(([latitude, longitude]) => [longitude, latitude]);
}

export function routeGeoJsonFromCoordinates(coordinates: number[][]) {
  if (coordinates.length < 2) {
    return null;
  }

  return { type: 'LineString', coordinates } as const;
}

export function isEligibleStravaActivity(activityType: string) {
  return STRAVA_ELIGIBLE_ACTIVITY_TYPES.has(activityType);
}

export function safeProcessingError(error: unknown) {
  const message = error instanceof Error ? error.message : 'Activity processing failed.';

  if (message.includes('rate limit')) {
    return 'Strava rate limit reached. Try syncing again later.';
  }

  if (message.includes('authorization is no longer valid')) {
    return 'Strava authorization is no longer valid. Disconnect and reconnect Strava.';
  }

  return 'This activity could not be processed. Try syncing it again later.';
}
