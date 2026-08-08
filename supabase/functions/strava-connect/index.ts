import { errorResponse, jsonResponse, optionsResponse } from '../_shared/http.ts';
import { createAdminClient, requireAuthenticatedUser, requiredEnvironment } from '../_shared/supabase.ts';

function base64Url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

async function hashState(state: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(state));
  return base64Url(new Uint8Array(digest));
}

Deno.serve(async (request) => {
  const preflight = optionsResponse(request);
  if (preflight) return preflight;

  if (request.method !== 'POST') {
    return errorResponse('Method not allowed.', 405);
  }

  try {
    const admin = createAdminClient();
    const user = await requireAuthenticatedUser(request, admin);
    const stateBytes = crypto.getRandomValues(new Uint8Array(32));
    const state = base64Url(stateBytes);
    const stateHash = await hashState(state);

    await admin.from('strava_oauth_states').delete().lt('expires_at', new Date().toISOString());

    const { error } = await admin.from('strava_oauth_states').insert({
      state_hash: stateHash,
      user_id: user.id,
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    });

    if (error) {
      throw new Error('The secure Strava connection request could not be created.');
    }

    const authorizationUrl = new URL('https://www.strava.com/oauth/authorize');
    authorizationUrl.search = new URLSearchParams({
      client_id: requiredEnvironment('STRAVA_CLIENT_ID'),
      redirect_uri: requiredEnvironment('STRAVA_REDIRECT_URI'),
      response_type: 'code',
      approval_prompt: 'auto',
      scope: 'activity:read',
      state,
    }).toString();

    return jsonResponse({ authorizationUrl: authorizationUrl.toString() });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Strava connection could not be started.';
    const status = message.includes('Authentication') || message.includes('session') ? 401 : 500;
    return errorResponse(message, status);
  }
});

