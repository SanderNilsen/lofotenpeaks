import { errorResponse, jsonResponse, optionsResponse } from '../_shared/http.ts';
import { createAdminClient, requireAuthenticatedUser } from '../_shared/supabase.ts';
import {
  fetchStravaJson,
  getUsableStravaAccessToken,
  isEligibleStravaActivity,
  normalizedLatLngCoordinates,
  routeGeoJsonFromCoordinates,
  safeProcessingError,
} from '../_shared/strava.ts';

type StravaActivity = {
  id: number;
  name?: string;
  sport_type?: string;
  type?: string;
  start_date?: string;
};

const SYNC_DAYS = 30;
const MAX_ACTIVITIES = 50;

Deno.serve(async (request) => {
  const preflight = optionsResponse(request);
  if (preflight) return preflight;

  if (request.method !== 'POST') {
    return errorResponse('Method not allowed.', 405);
  }

  try {
    const admin = createAdminClient();
    const user = await requireAuthenticatedUser(request, admin);
    const accessToken = await getUsableStravaAccessToken(admin, user.id);
    const after = Math.floor((Date.now() - SYNC_DAYS * 24 * 60 * 60 * 1000) / 1000);
    const activities = (await fetchStravaJson(
      `/athlete/activities?after=${after}&page=1&per_page=${MAX_ACTIVITIES}`,
      accessToken,
    )) as StravaActivity[];

    if (!Array.isArray(activities)) {
      throw new Error('Strava returned an unexpected activities response.');
    }

    const activityIds = activities.map((activity) => String(activity.id));
    const { data: existingRows, error: existingError } = activityIds.length
      ? await admin
          .from('strava_activities')
          .select('id, strava_activity_id, processing_status')
          .eq('user_id', user.id)
          .in('strava_activity_id', activityIds)
      : { data: [], error: null };

    if (existingError) {
      throw new Error('Previously synchronized activities could not be checked.');
    }

    const existingByActivityId = new Map(
      (existingRows ?? []).map((row) => [String(row.strava_activity_id), row]),
    );
    const summary = {
      fetched: activities.length,
      processed: 0,
      skipped: 0,
      withoutGps: 0,
      matches: 0,
      newSuggestions: 0,
      failed: 0,
    };
    const completedStatuses = new Set(['matched', 'no_match', 'no_gps', 'skipped']);

    for (const activity of activities) {
      const externalId = String(activity.id);
      const existing = existingByActivityId.get(externalId);

      if (existing && completedStatuses.has(existing.processing_status)) {
        summary.skipped += 1;
        continue;
      }

      const activityType = String(activity.sport_type || activity.type || 'Unknown').slice(0, 80);
      const activityName = String(activity.name || 'Strava activity').trim().slice(0, 200) || 'Strava activity';
      const activityStartedAt = activity.start_date ? new Date(activity.start_date) : null;

      if (!activityStartedAt || Number.isNaN(activityStartedAt.getTime())) {
        summary.failed += 1;
        continue;
      }

      const { data: activityRecord, error: activityError } = await admin
        .from('strava_activities')
        .upsert(
          {
            user_id: user.id,
            strava_activity_id: externalId,
            activity_name: activityName,
            activity_type: activityType,
            activity_started_at: activityStartedAt.toISOString(),
            processing_status: isEligibleStravaActivity(activityType) ? 'processing' : 'skipped',
            processing_error: null,
            processed_at: isEligibleStravaActivity(activityType) ? null : new Date().toISOString(),
          },
          { onConflict: 'user_id,strava_activity_id' },
        )
        .select('id')
        .single();

      if (activityError || !activityRecord) {
        summary.failed += 1;
        continue;
      }

      if (!isEligibleStravaActivity(activityType)) {
        summary.skipped += 1;
        continue;
      }

      try {
        const stream = await fetchStravaJson(
          `/activities/${encodeURIComponent(externalId)}/streams?keys=latlng&key_by_type=true`,
          accessToken,
        );
        const route = routeGeoJsonFromCoordinates(normalizedLatLngCoordinates(stream));

        if (!route) {
          await admin
            .from('strava_activities')
            .update({
              processing_status: 'no_gps',
              processing_error: null,
              processed_at: new Date().toISOString(),
            })
            .eq('id', activityRecord.id);
          summary.withoutGps += 1;
          continue;
        }

        const { data: matchResult, error: matchError } = await admin.rpc('match_strava_activity_route', {
          p_user_id: user.id,
          p_activity_record_id: activityRecord.id,
          p_route_geojson: route,
        });

        if (matchError) throw matchError;

        const result = matchResult?.[0] ?? { matches_found: 0, suggestions_created: 0 };
        summary.processed += 1;
        summary.matches += Number(result.matches_found) || 0;
        summary.newSuggestions += Number(result.suggestions_created) || 0;
      } catch (activityProcessingError) {
        console.error('Strava activity processing failed', {
          userId: user.id,
          activityId: externalId,
          error: activityProcessingError instanceof Error ? activityProcessingError.message : 'Unknown error',
        });
        await admin
          .from('strava_activities')
          .update({
            processing_status: 'error',
            processing_error: safeProcessingError(activityProcessingError),
            processed_at: new Date().toISOString(),
          })
          .eq('id', activityRecord.id);
        summary.failed += 1;
      }
    }

    const { error: syncUpdateError } = await admin
      .from('strava_connections')
      .update({ last_synced_at: new Date().toISOString() })
      .eq('user_id', user.id);

    if (syncUpdateError) {
      throw new Error('Activities were processed, but the synchronization time could not be saved.');
    }

    return jsonResponse({ summary, windowDays: SYNC_DAYS });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Strava activities could not be synchronized.';
    const status = message.includes('Authentication') || message.includes('session') ? 401 : 400;
    return errorResponse(message, status);
  }
});
