import {
  isEligibleStravaActivity,
  normalizedLatLngCoordinates,
  refreshStravaToken,
  routeGeoJsonFromCoordinates,
  safeProcessingError,
  tokenNeedsRefresh,
} from './strava.ts';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function assertEquals(actual: unknown, expected: unknown, message: string) {
  const actualJson = JSON.stringify(actual);
  const expectedJson = JSON.stringify(expected);
  assert(actualJson === expectedJson, `${message}: expected ${expectedJson}, received ${actualJson}`);
}

Deno.test('token expiry uses a one-hour refresh leeway', () => {
  const now = Date.parse('2026-08-08T10:00:00.000Z');

  assert(tokenNeedsRefresh('2026-08-08T10:59:59.000Z', now), 'Token inside leeway should refresh');
  assert(!tokenNeedsRefresh('2026-08-08T11:00:01.000Z', now), 'Token outside leeway should remain usable');
  assert(tokenNeedsRefresh('not-a-date', now), 'Invalid expiry should refresh');
});

Deno.test('refresh sends server credentials and returns rotated tokens', async () => {
  let requestBody = '';
  const mockedFetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    requestBody = String(init?.body ?? '');
    return new Response(
      JSON.stringify({ access_token: 'new-access', refresh_token: 'new-refresh', expires_at: 1786186800 }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  }) as typeof fetch;

  const refreshed = await refreshStravaToken('old-refresh', mockedFetch, {
    clientId: 'client-id',
    clientSecret: 'server-secret',
  });

  assertEquals(refreshed.access_token, 'new-access', 'Access token should be returned');
  assertEquals(refreshed.refresh_token, 'new-refresh', 'Rotated refresh token should be returned');
  assert(requestBody.includes('grant_type=refresh_token'), 'Refresh grant should be sent');
  assert(requestBody.includes('refresh_token=old-refresh'), 'Existing refresh token should be sent');
  assert(requestBody.includes('client_secret=server-secret'), 'Server credential should be sent by server code');
});

Deno.test('refresh maps Strava rate limits to a safe error', async () => {
  const mockedFetch = (async () =>
    new Response(JSON.stringify({ message: 'Rate Limit Exceeded' }), {
      status: 429,
      headers: { 'Content-Type': 'application/json' },
    })) as typeof fetch;

  let message = '';
  try {
    await refreshStravaToken('old-refresh', mockedFetch, {
      clientId: 'client-id',
      clientSecret: 'server-secret',
    });
  } catch (error) {
    message = error instanceof Error ? error.message : '';
  }

  assertEquals(message, 'Strava rate limit reached. Try syncing again later.', 'Rate-limit message should be safe');
});

Deno.test('coordinate normalization removes malformed points and swaps to longitude latitude', () => {
  const coordinates = normalizedLatLngCoordinates({
    latlng: {
      data: [
        [68.1, 13.2],
        ['bad', 13.3],
        [91, 14],
        [68.2, 181],
        [68.3, 13.4, 99],
      ],
    },
  });

  assertEquals(
    coordinates,
    [
      [13.2, 68.1],
      [13.4, 68.3],
    ],
    'Only valid coordinate points should remain',
  );
  assertEquals(routeGeoJsonFromCoordinates(coordinates), { type: 'LineString', coordinates }, 'Route should be built');
});

Deno.test('missing or one-point GPS streams do not create routes', () => {
  assertEquals(normalizedLatLngCoordinates(null), [], 'Missing stream should produce no points');
  assertEquals(routeGeoJsonFromCoordinates([]), null, 'Empty points should produce no route');
  assertEquals(routeGeoJsonFromCoordinates([[13.2, 68.1]]), null, 'One point should produce no route');
});

Deno.test('eligible activity types are intentionally limited', () => {
  for (const type of ['Hike', 'TrailRun', 'Run', 'Walk']) {
    assert(isEligibleStravaActivity(type), `${type} should be eligible`);
  }

  for (const type of ['Ride', 'AlpineSki', 'Swim', 'VirtualRun']) {
    assert(!isEligibleStravaActivity(type), `${type} should be skipped`);
  }
});

Deno.test('processing errors do not expose raw internal details', () => {
  const safe = safeProcessingError(new Error(`Sensitive-looking failure\n${'x'.repeat(400)}`));
  assertEquals(
    safe,
    'This activity could not be processed. Try syncing it again later.',
    'Unexpected internal errors should be replaced',
  );
});
