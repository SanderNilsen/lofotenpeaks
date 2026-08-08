import { createAdminClient, requiredEnvironment } from '../_shared/supabase.ts';
import { STRAVA_TOKEN_URL } from '../_shared/strava.ts';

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

function accountRedirect(status: string, reason?: string) {
  const target = new URL('/account', requiredEnvironment('APP_URL'));
  target.searchParams.set('section', 'profile');
  target.searchParams.set('strava', status);
  if (reason) target.searchParams.set('reason', reason);
  return Response.redirect(target.toString(), 302);
}

Deno.serve(async (request) => {
  if (request.method !== 'GET') {
    return new Response('Method not allowed.', { status: 405 });
  }

  const requestUrl = new URL(request.url);
  const state = requestUrl.searchParams.get('state');
  const code = requestUrl.searchParams.get('code');
  const oauthError = requestUrl.searchParams.get('error');

  if (!state) {
    return accountRedirect('error', 'invalid-callback');
  }

  try {
    const admin = createAdminClient();
    const stateHash = await hashState(state);
    const { data: stateUserId, error: stateError } = await admin.rpc('consume_strava_oauth_state', {
      p_state_hash: stateHash,
    });

    if (stateError || !stateUserId) {
      return accountRedirect('error', 'invalid-state');
    }

    if (oauthError === 'access_denied') {
      return accountRedirect('denied');
    }

    if (!code) {
      return accountRedirect('error', 'invalid-callback');
    }

    const tokenResponse = await fetch(STRAVA_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: requiredEnvironment('STRAVA_CLIENT_ID'),
        client_secret: requiredEnvironment('STRAVA_CLIENT_SECRET'),
        code,
        grant_type: 'authorization_code',
      }),
    });
    const tokenBody = await tokenResponse.json().catch(() => null);

    if (!tokenResponse.ok || !tokenBody?.access_token || !tokenBody?.refresh_token || !tokenBody?.athlete?.id) {
      return accountRedirect('error', 'token-exchange');
    }

    const grantedScope = requestUrl.searchParams.get('scope') ?? tokenBody.scope ?? '';
    const scopes = String(grantedScope)
      .split(/[\s,]+/)
      .map((scope) => scope.trim())
      .filter(Boolean);

    if (!scopes.includes('activity:read')) {
      return accountRedirect('error', 'missing-scope');
    }

    const athlete = tokenBody.athlete;
    const { error: connectionError } = await admin.from('strava_connections').upsert(
      {
        user_id: stateUserId,
        athlete_id: athlete.id,
        athlete_first_name: athlete.firstname || null,
        athlete_last_name: athlete.lastname || null,
        scopes,
        access_token: tokenBody.access_token,
        refresh_token: tokenBody.refresh_token,
        token_expires_at: new Date(tokenBody.expires_at * 1000).toISOString(),
      },
      { onConflict: 'user_id' },
    );

    if (connectionError) {
      return accountRedirect('error', 'connection-conflict');
    }

    return accountRedirect('connected');
  } catch (_error) {
    return accountRedirect('error', 'server-error');
  }
});
