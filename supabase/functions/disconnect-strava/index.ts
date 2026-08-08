import { errorResponse, jsonResponse, optionsResponse } from '../_shared/http.ts';
import { createAdminClient, requireAuthenticatedUser, requiredEnvironment } from '../_shared/supabase.ts';
import { STRAVA_REVOKE_URL } from '../_shared/strava.ts';

Deno.serve(async (request) => {
  const preflight = optionsResponse(request);
  if (preflight) return preflight;

  if (request.method !== 'POST') {
    return errorResponse('Method not allowed.', 405);
  }

  try {
    const admin = createAdminClient();
    const user = await requireAuthenticatedUser(request, admin);
    const { data: connection, error: connectionError } = await admin
      .from('strava_connections')
      .select('refresh_token')
      .eq('user_id', user.id)
      .maybeSingle();

    if (connectionError) {
      throw new Error('The Strava connection could not be loaded for secure disconnection.');
    }

    let revokeWarning: string | null = null;

    if (connection?.refresh_token) {
      try {
        const credentials = btoa(
          `${requiredEnvironment('STRAVA_CLIENT_ID')}:${requiredEnvironment('STRAVA_CLIENT_SECRET')}`,
        );
        const revokeResponse = await fetch(STRAVA_REVOKE_URL, {
          method: 'POST',
          headers: {
            Authorization: `Basic ${credentials}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            token: connection.refresh_token,
            token_type_hint: 'refresh_token',
          }),
        });

        if (!revokeResponse.ok) {
          revokeWarning = 'Local Strava data was removed, but remote authorization could not be revoked. Remove Lofoten Peaks from Strava settings.';
        }
      } catch (_error) {
        revokeWarning = 'Local Strava data was removed, but remote authorization could not be revoked. Remove Lofoten Peaks from Strava settings.';
      }
    }

    const { error: cleanupError } = await admin.rpc('disconnect_strava_data', { p_user_id: user.id });

    if (cleanupError) {
      return errorResponse('Strava data could not be removed. Please try again.', 500);
    }

    return jsonResponse({ disconnected: true, warning: revokeWarning });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Strava could not be disconnected.';
    const status = message.includes('Authentication') || message.includes('session') ? 401 : 500;
    return errorResponse(message, status);
  }
});
