import { requireSupabaseClient } from './client.js';
import { LEGAL_DOCUMENT_VERSIONS } from '../legal.js';
import { isSafeGuideSlug } from '../urlSafety.js';

const DEFAULT_GUIDE_IMAGE = '/images/homebanner-900.jpg';

const GUIDE_FALLBACK_COPY = Object.freeze({
  en: {
    mountainImageAlt: (name) => `${name} mountain view`,
    trailImageAlt: (name) => `${name} trail view`,
    safetyNote: 'Verify route conditions, weather, and access locally before hiking.',
  },
  nb: {
    mountainImageAlt: (name) => `${name} i Lofoten`,
    trailImageAlt: (name) => `Utsikt fra turen til ${name}`,
    safetyNote: 'Kontroller lokale ruteforhold, vær og adkomst før turen.',
  },
});

function getGuideFallbackCopy(locale) {
  return GUIDE_FALLBACK_COPY[locale] ?? GUIDE_FALLBACK_COPY.en;
}

function imagePathToSrc(path) {
  if (!path) {
    return DEFAULT_GUIDE_IMAGE;
  }

  return path;
}

function safePathSlug(slug) {
  return slug.replace(/[^a-z0-9-]/g, '-');
}

function getPublicStoragePath(publicUrl, bucket) {
  const marker = `/storage/v1/object/public/${bucket}/`;
  const index = publicUrl?.indexOf(marker) ?? -1;

  if (index === -1) {
    return null;
  }

  return decodeURIComponent(publicUrl.slice(index + marker.length));
}

function getFileName(path) {
  return path?.split('/').pop() ?? '';
}

function pointFromLatLng(lat, lng) {
  if (lat === null || lat === undefined || lng === null || lng === undefined) {
    return null;
  }

  return [Number(lat), Number(lng)];
}

function routeFromGeoJson(routeGeoJson) {
  if (routeGeoJson?.type !== 'LineString' || !Array.isArray(routeGeoJson.coordinates)) {
    return null;
  }

  const route = routeGeoJson.coordinates
    .map(([lng, lat]) => [Number(lat), Number(lng)])
    .filter(([lat, lng]) => Number.isFinite(lat) && Number.isFinite(lng));

  return route.length > 0 ? route : null;
}

function hasLocalizedText(value) {
  return typeof value === 'string' ? value.trim().length > 0 : value !== null && value !== undefined;
}

function mergeLocalizedObject(base, translation) {
  if (!translation || typeof translation !== 'object' || Array.isArray(translation)) {
    return base;
  }

  return Object.entries(translation).reduce(
    (result, [key, value]) => {
      if (hasLocalizedText(value) && (!Array.isArray(value) || value.length > 0)) {
        result[key] = value;
      }
      return result;
    },
    { ...(base && typeof base === 'object' && !Array.isArray(base) ? base : {}) },
  );
}

function isMissingTranslationSchemaError(error) {
  return ['42P01', 'PGRST205'].includes(error?.code);
}

async function getGuideTranslationRows(client, locale) {
  if (locale === 'en') {
    return { mountains: [], trails: [], images: [] };
  }

  const [mountainsResult, trailsResult, imagesResult] = await Promise.all([
    client.from('mountain_translations').select('*').eq('locale', locale),
    client.from('trail_translations').select('*').eq('locale', locale),
    client.from('trail_image_translations').select('*').eq('locale', locale),
  ]);
  const results = [mountainsResult, trailsResult, imagesResult];
  const unexpectedError = results.map((result) => result.error).find((error) => error && !isMissingTranslationSchemaError(error));

  if (unexpectedError) {
    throw unexpectedError;
  }

  return {
    mountains: mountainsResult.error ? [] : (mountainsResult.data ?? []),
    trails: trailsResult.error ? [] : (trailsResult.data ?? []),
    images: imagesResult.error ? [] : (imagesResult.data ?? []),
  };
}

function getGuideTranslationMaps(translations) {
  return {
    mountains: new Map(translations.mountains.map((translation) => [translation.mountain_id, translation])),
    trails: new Map(translations.trails.map((translation) => [translation.trail_id, translation])),
    images: new Map(translations.images.map((translation) => [String(translation.trail_image_id), translation])),
  };
}

function localizedDuration(value, locale) {
  if (locale !== 'nb' || typeof value !== 'string') return value;
  return value.replace(/^([0-9. –-]+) hours( round trip)?$/i, (_, hours, round) =>
    hours.replaceAll('.', ',') + ' timer' + (round ? ' tur-retur' : ''));
}

function applyGuideTranslations(rows, translations, locale) {
  const maps = getGuideTranslationMaps(translations);

  return (rows ?? []).map((row) => {
    const mountainTranslation = maps.mountains.get(row.mountain_id);
    const trailTranslation = maps.trails.get(row.trail_id);

    return {
      ...row,
      content_locale: locale,
      mountain_translation_available: Boolean(mountainTranslation),
      trail_translation_available: Boolean(trailTranslation),
      mountain_summary: hasLocalizedText(mountainTranslation?.summary)
        ? mountainTranslation.summary
        : row.mountain_summary,
      mountain_description: hasLocalizedText(mountainTranslation?.description)
        ? mountainTranslation.description
        : row.mountain_description,
      mountain_seo_title: mountainTranslation?.seo_title ?? null,
      mountain_seo_description: mountainTranslation?.seo_description ?? null,
      trail_summary: hasLocalizedText(trailTranslation?.summary) ? trailTranslation.summary : row.trail_summary,
      trail_description: hasLocalizedText(trailTranslation?.description)
        ? trailTranslation.description
        : row.trail_description,
      estimated_duration: localizedDuration(hasLocalizedText(trailTranslation?.estimated_duration)
        ? trailTranslation.estimated_duration
        : row.estimated_duration, locale),
      route_note: hasLocalizedText(trailTranslation?.route_note) ? trailTranslation.route_note : row.route_note,
      safety_notes:
        Array.isArray(trailTranslation?.safety_notes) && trailTranslation.safety_notes.length > 0
          ? trailTranslation.safety_notes
          : row.safety_notes,
      guide: mergeLocalizedObject(row.guide, trailTranslation?.guide),
      trail_seo_title: trailTranslation?.seo_title ?? null,
      trail_seo_description: trailTranslation?.seo_description ?? null,
      images: Array.isArray(row.images)
        ? row.images.map((image) => ({
            ...image,
            alt: maps.images.get(String(image.id))?.alt?.trim() || image.alt,
          }))
        : row.images,
    };
  });
}

function transformGuideRow(row) {
  const fallbackCopy = getGuideFallbackCopy(row.content_locale);
  const heroSrc = imagePathToSrc(row.hero_image_path);
  const remoteImages = Array.isArray(row.images) ? row.images : [];
  const imageCredits = remoteImages
    .map((image) => ({
      fileName: getFileName(image.filePath),
      source: image.source,
      license: image.license,
      creditUrl: image.creditUrl,
    }))
    .filter((credit) => credit.fileName || credit.source || credit.license || credit.creditUrl);
  const images =
    remoteImages.length > 0
      ? remoteImages.map((image) => ({
          src: imagePathToSrc(image.filePath),
          alt: image.alt || fallbackCopy.trailImageAlt(row.mountain_name),
        }))
      : [{ src: heroSrc, alt: fallbackCopy.mountainImageAlt(row.mountain_name) }];
  const trailImages = remoteImages.map((image) => ({
    id: image.id,
    src: imagePathToSrc(image.filePath),
    filePath: image.filePath,
    alt: image.alt || fallbackCopy.trailImageAlt(row.mountain_name),
    source: image.source ?? '',
    license: image.license ?? '',
    creditUrl: image.creditUrl ?? '',
    sortOrder: image.sortOrder ?? 0,
  }));
  const route = routeFromGeoJson(row.route_geojson);
  const summitPoint =
    pointFromLatLng(row.summit_lat, row.summit_lng) ?? pointFromLatLng(row.end_lat, row.end_lng);
  const startPoint = route?.[0] ?? summitPoint;
  const endPoint = summitPoint;
  const guide = row.guide && typeof row.guide === 'object' && !Array.isArray(row.guide) ? row.guide : null;
  const safetyNotes = Array.isArray(row.safety_notes) && row.safety_notes.length > 0
    ? row.safety_notes
    : [fallbackCopy.safetyNote];

  const mountain = {
    id: row.mountain_id,
    slug: row.mountain_slug,
    name: row.mountain_name,
    published: row.mountain_published ?? true,
    weatherLocationId: row.weather_location_id,
    region: row.region,
    heightMeters: row.height_meters,
    checkInRadiusMeters: row.check_in_radius_meters ?? 200,
    checkInPoints: row.check_in_points ?? 10,
    coordinates:
      row.summit_lat != null && row.summit_lng != null
        ? { lat: Number(row.summit_lat), lng: Number(row.summit_lng) }
        : null,
    difficulty: row.mountain_difficulty,
    summary: row.mountain_summary,
    description: row.mountain_description,
    seoTitle: row.mountain_seo_title ?? null,
    seoDescription: row.mountain_seo_description ?? null,
    contentLocale: row.content_locale ?? 'en',
    translationAvailable: row.mountain_translation_available ?? true,
    heroImagePath: row.hero_image_path ?? '',
    heroImage: { src: heroSrc, alt: fallbackCopy.mountainImageAlt(row.mountain_name) },
    images,
    imageCredits,
    trailIds: row.trail_id ? [row.trail_id] : [],
  };

  const trail = row.trail_id
    ? {
        id: row.trail_id,
        slug: row.trail_slug,
        mountainId: row.mountain_id,
        published: row.trail_published ?? true,
        weatherLocationId: row.weather_location_id,
        checkInRadiusMeters: row.check_in_radius_meters ?? 200,
        checkInPoints: row.check_in_points ?? 10,
        name: row.trail_name,
        summary: row.trail_summary,
        description: row.trail_description,
        seoTitle: row.trail_seo_title ?? null,
        seoDescription: row.trail_seo_description ?? null,
        contentLocale: row.content_locale ?? 'en',
        translationAvailable: row.trail_translation_available ?? true,
        lengthKm: row.length_km == null ? null : Number(row.length_km),
        elevationGainMeters: row.elevation_gain_meters ?? null,
        estimatedDuration: row.estimated_duration,
        difficulty: row.trail_difficulty,
        startPoint,
        endPoint,
        routeGeojson: row.route_geojson,
        route: route ?? [summitPoint].filter(Boolean),
        routeNote: row.route_note,
        gpxStoragePath: row.gpx_storage_path,
        safetyNotes,
        guide,
        editorial: guide?.editorial?.[row.content_locale],
        lastReviewedAt: row.last_reviewed_at ?? null,
        reviewedBy: row.reviewed_by ?? null,
        reviewStatus: row.review_status ?? 'unreviewed',
        nextReviewDue: row.next_review_due ?? null,
        images: trailImages,
        imageCredits,
      }
    : null;

  return { mountain, trail };
}

function mergeGuideRows(rows) {
  const guides = (rows ?? []).map(transformGuideRow);
  const mountainsById = new Map();
  const trails = [];

  guides.forEach(({ mountain, trail }) => {
    if (!mountainsById.has(mountain.id)) {
      mountainsById.set(mountain.id, mountain);
    }

    if (trail) {
      trails.push(trail);

      const savedMountain = mountainsById.get(mountain.id);
      if (!savedMountain.trailIds.includes(trail.id)) {
        savedMountain.trailIds = [...savedMountain.trailIds, trail.id];
      }
    }
  });

  return {
    guides,
    mountains: [...mountainsById.values()],
    trails,
  };
}

export async function signUpWithEmail({ email, password, displayName }) {
  const client = requireSupabaseClient();
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: {
      data: {
        display_name: displayName.trim(),
        terms_accepted: true,
        terms_version: LEGAL_DOCUMENT_VERSIONS.terms,
        privacy_acknowledged: true,
        privacy_version: LEGAL_DOCUMENT_VERSIONS.privacy,
      },
    },
  });

  if (error) {
    throw error;
  }

  return data;
}

export async function resendConfirmationEmail(email) {
  const client = requireSupabaseClient();
  const { error } = await client.auth.resend({ type: 'signup', email });
  if (error) {
    throw error;
  }
}

export async function signInWithEmail({ email, password }) {
  const client = requireSupabaseClient();
  const { data, error } = await client.auth.signInWithPassword({ email, password });

  if (error) {
    throw error;
  }

  return data;
}

export async function signOut() {
  const client = requireSupabaseClient();
  const { error } = await client.auth.signOut();

  if (error) {
    throw error;
  }
}

export async function getProfile(userId) {
  const client = requireSupabaseClient();
  const { data, error } = await client
    .from('profiles')
    .select('display_name, avatar_url, bio, created_at, updated_at')
    .eq('id', userId)
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function updateProfile(userId, updates) {
  const client = requireSupabaseClient();
  const { data, error } = await client
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select('display_name, avatar_url, bio, created_at, updated_at')
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function getIsAdmin() {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('is_admin');

  if (error) {
    throw error;
  }

  return Boolean(data);
}

export async function getMyLegalAcceptanceStatus() {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('get_my_legal_acceptance_status');

  if (error) {
    throw error;
  }

  return data;
}

export async function acceptCurrentLegalDocuments() {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('accept_current_legal_documents', {
    p_terms_version: LEGAL_DOCUMENT_VERSIONS.terms,
    p_privacy_version: LEGAL_DOCUMENT_VERSIONS.privacy,
    p_source: 'account-settings',
  });

  if (error) {
    throw error;
  }

  return data;
}

async function invokeStravaFunction(name) {
  const client = requireSupabaseClient();
  const { data, error } = await client.functions.invoke(name, { method: 'POST' });

  if (error) {
    let message = error.message;

    try {
      const responseBody = await error.context?.json();
      message = responseBody?.error || message;
    } catch {
      // Keep the safe function error when no JSON body is available.
    }

    throw new Error(message || 'The Strava request could not be completed.');
  }

  return data;
}

export async function getMyStravaConnection() {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('get_my_strava_connection');

  if (error) {
    throw error;
  }

  const row = data?.[0];

  return {
    connected: Boolean(row?.connected),
    athleteId: row?.athlete_id ?? null,
    athleteName: row?.athlete_name ?? null,
    scopes: row?.scopes ?? [],
    lastSyncedAt: row?.last_synced_at ?? null,
    connectedAt: row?.connected_at ?? null,
  };
}

export async function getPendingStravaSuggestions() {
  const client = requireSupabaseClient();
  const { data, error } = await client
    .from('strava_checkin_suggestions')
    .select(
      `
        id,
        mountain_id,
        trail_id,
        activity_started_at,
        minimum_distance_meters,
        status,
        mountains(name, slug),
        strava_activities(activity_name, activity_type)
      `,
    )
    .eq('status', 'pending')
    .order('activity_started_at', { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []).map((suggestion) => {
    const mountain = Array.isArray(suggestion.mountains) ? suggestion.mountains[0] : suggestion.mountains;
    const activity = Array.isArray(suggestion.strava_activities)
      ? suggestion.strava_activities[0]
      : suggestion.strava_activities;

    return {
      id: suggestion.id,
      mountainId: suggestion.mountain_id,
      trailId: suggestion.trail_id,
      activityStartedAt: suggestion.activity_started_at,
      minimumDistanceMeters: Number(suggestion.minimum_distance_meters),
      status: suggestion.status,
      mountain: mountain ? { name: mountain.name, slug: mountain.slug } : null,
      activity: activity
        ? { activityName: activity.activity_name, activityType: activity.activity_type }
        : null,
    };
  });
}

export async function startStravaConnection() {
  return invokeStravaFunction('strava-connect');
}

export async function syncStravaActivities() {
  return invokeStravaFunction('sync-strava-activities');
}

export async function disconnectStrava() {
  return invokeStravaFunction('disconnect-strava');
}

export async function confirmStravaCheckInSuggestion(suggestionId) {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('confirm_strava_checkin_suggestion', {
    p_suggestion_id: suggestionId,
  });

  if (error) {
    throw error;
  }

  return data;
}

export async function dismissStravaCheckInSuggestion(suggestionId) {
  const client = requireSupabaseClient();
  const { error } = await client.rpc('dismiss_strava_checkin_suggestion', {
    p_suggestion_id: suggestionId,
  });

  if (error) {
    throw error;
  }
}

export async function getRemoteMountainGuides(locale = 'en') {
  const client = requireSupabaseClient();
  const { data, error } = await client
    .from('mountain_guides')
    .select('*')
    .order('mountain_name', { ascending: true });

  if (error) {
    throw error;
  }

  const translations = await getGuideTranslationRows(client, locale);
  return getPublicGuideContent(data, translations, locale);
}

// Shared by the public reader and the request-time HTML's inert bootstrap data.
export function getPublicGuideContent(rows, translations, locale) {
  const localizedRows = applyGuideTranslations(rows, translations, locale).filter(
    (row) => isSafeGuideSlug(row.mountain_slug) && (!row.trail_id || isSafeGuideSlug(row.trail_slug)),
  );
  const { mountains, trails } = mergeGuideRows(localizedRows);

  return {
    mountains,
    trails,
  };
}

export async function getAdminMountainGuides() {
  const client = requireSupabaseClient();
  const { data, error } = await client
    .from('admin_mountain_guides')
    .select('*')
    .order('mountain_name', { ascending: true });

  if (error) {
    throw error;
  }

  const translations = await getGuideTranslationRows(client, 'nb');
  const translationMaps = getGuideTranslationMaps(translations);

  return mergeGuideRows(data).guides.map((guide) => ({
    ...guide,
    translations: {
      nb: {
        mountain: translationMaps.mountains.get(guide.mountain.id) ?? null,
        trail: translationMaps.trails.get(guide.trail?.id) ?? null,
        images: (guide.trail?.images ?? []).map((image) => ({
          trailImageId: image.id,
          alt: translationMaps.images.get(String(image.id))?.alt ?? '',
        })),
      },
    },
  }));
}

export async function upsertAdminGuideTranslation({
  mountainId,
  trailId,
  locale = 'nb',
  mountain,
  trail,
  images = [],
}) {
  const client = requireSupabaseClient();
  const { error: mountainError } = await client.from('mountain_translations').upsert(
    {
      mountain_id: mountainId,
      locale,
      summary: mountain.summary || null,
      description: mountain.description || null,
      seo_title: mountain.seoTitle || null,
      seo_description: mountain.seoDescription || null,
    },
    { onConflict: 'mountain_id,locale' },
  );

  if (mountainError) {
    throw mountainError;
  }

  const { error: trailError } = await client.from('trail_translations').upsert(
    {
      trail_id: trailId,
      locale,
      summary: trail.summary || null,
      description: trail.description || null,
      estimated_duration: trail.estimatedDuration || null,
      route_note: trail.routeNote || null,
      safety_notes: trail.safetyNotes ?? [],
      guide: trail.guide ?? {},
      seo_title: trail.seoTitle || null,
      seo_description: trail.seoDescription || null,
    },
    { onConflict: 'trail_id,locale' },
  );

  if (trailError) {
    throw trailError;
  }

  await upsertAdminTrailImageTranslations({ locale, images });
}

export async function upsertAdminTrailImageTranslations({ locale = 'nb', images = [] }) {
  const imageRows = images
    .filter((image) => image.trailImageId)
    .map((image) => ({
      trail_image_id: image.trailImageId,
      locale,
      alt: image.alt?.trim() || null,
    }));

  if (imageRows.length === 0) {
    return;
  }

  const client = requireSupabaseClient();
  const { error } = await client
    .from('trail_image_translations')
    .upsert(imageRows, { onConflict: 'trail_image_id,locale' });

  if (error) {
    throw error;
  }
}

export async function uploadAdminMountainImage({ file, slug }) {
  const client = requireSupabaseClient();
  const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const safeSlug = safePathSlug(slug);
  const filePath = `mountains/${safeSlug}/${Date.now()}.${extension}`;
  const { error } = await client.storage.from('mountain-images').upload(filePath, file, {
    cacheControl: '3600',
    upsert: false,
  });

  if (error) {
    throw error;
  }

  const { data } = client.storage.from('mountain-images').getPublicUrl(filePath);

  return data.publicUrl;
}

export async function uploadAdminTrailGpx({ file, slug }) {
  const client = requireSupabaseClient();
  const safeSlug = safePathSlug(slug);
  const filePath = `routes/${safeSlug}/${Date.now()}.gpx`;
  const { error } = await client.storage.from('trail-gpx').upload(filePath, file, {
    cacheControl: '3600',
    upsert: false,
  });

  if (error) {
    throw error;
  }

  return filePath;
}

export async function deleteAdminTrailGpx({ trailId, storagePath }) {
  const client = requireSupabaseClient();
  const { data, error } = await client
    .from('trails')
    .update({
      gpx_storage_path: null,
      route_geojson: null,
      route_note: 'Only the summit point is shown until GPX route data is uploaded. Verify the route independently before hiking.',
    })
    .eq('id', trailId)
    .select('id')
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error('Trail GPX route not found.');
  }

  if (storagePath) {
    const { error: storageError } = await client.storage.from('trail-gpx').remove([storagePath]);

    if (storageError) {
      throw storageError;
    }
  }
}

export async function createAdminMountainGuide(guide) {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('admin_create_mountain_guide', {
    p_mountain_id: guide.id,
    p_slug: guide.slug,
    p_name: guide.name,
    p_region: guide.region,
    p_height_meters: guide.heightMeters,
    p_summit_lat: guide.summitLat,
    p_summit_lng: guide.summitLng,
    p_difficulty: guide.difficulty,
    p_summary: guide.summary,
    p_description: guide.description,
    p_weather_location_id: guide.weatherLocationId,
    p_hero_image_path: guide.heroImagePath,
    p_trail_length_km: guide.lengthKm,
    p_trail_elevation_gain_meters: guide.elevationGainMeters,
    p_trail_estimated_duration: guide.estimatedDuration,
    p_start_lat: guide.summitLat,
    p_start_lng: guide.summitLng,
    p_check_in_radius_meters: guide.checkInRadiusMeters,
    p_check_in_points: guide.checkInPoints,
    p_route_note: guide.routeNote,
    p_route_geojson: guide.routeGeojson,
    p_gpx_storage_path: guide.gpxStoragePath,
    p_safety_notes: guide.safetyNotes,
    p_guide: guide.guide,
  });

  if (error) {
    throw error;
  }

  return data?.[0] ?? data;
}

export async function updateAdminMountainGuide(guide) {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('admin_update_mountain_guide', {
    p_mountain_id: guide.id,
    p_trail_id: guide.trailId,
    p_slug: guide.slug,
    p_name: guide.name,
    p_region: guide.region,
    p_height_meters: guide.heightMeters,
    p_summit_lat: guide.summitLat,
    p_summit_lng: guide.summitLng,
    p_difficulty: guide.difficulty,
    p_summary: guide.summary,
    p_description: guide.description,
    p_weather_location_id: guide.weatherLocationId,
    p_hero_image_path: guide.heroImagePath,
    p_trail_length_km: guide.lengthKm,
    p_trail_elevation_gain_meters: guide.elevationGainMeters,
    p_trail_estimated_duration: guide.estimatedDuration,
    p_start_lat: guide.summitLat,
    p_start_lng: guide.summitLng,
    p_check_in_radius_meters: guide.checkInRadiusMeters,
    p_check_in_points: guide.checkInPoints,
    p_route_note: guide.routeNote,
    p_route_geojson: guide.routeGeojson,
    p_gpx_storage_path: guide.gpxStoragePath,
    p_safety_notes: guide.safetyNotes,
    p_guide: guide.guide,
  });

  if (error) {
    throw error;
  }

  return data?.[0] ?? data;
}

export async function setAdminMountainGuidePublished({ mountainId, trailId, published }) {
  const client = requireSupabaseClient();
  const { error } = await client.rpc('admin_set_mountain_guide_published', {
    p_mountain_id: mountainId,
    p_trail_id: trailId,
    p_published: published,
  });

  if (error) {
    throw error;
  }
}

export async function deleteAdminMountainGuide({ mountainId }) {
  const client = requireSupabaseClient();
  const { error } = await client.rpc('admin_delete_mountain_guide', {
    p_mountain_id: mountainId,
  });

  if (error) {
    throw error;
  }
}

export async function addAdminTrailImage(image) {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('admin_add_trail_image', {
    p_trail_id: image.trailId,
    p_file_path: image.filePath,
    p_alt: image.alt,
    p_source: image.source,
    p_license: image.license,
    p_credit_url: image.creditUrl,
    p_sort_order: image.sortOrder,
  });

  if (error) {
    throw error;
  }

  return data;
}

export async function updateAdminTrailImage(image) {
  const client = requireSupabaseClient();
  const { error } = await client.rpc('admin_update_trail_image', {
    p_image_id: image.id,
    p_alt: image.alt,
    p_source: image.source,
    p_license: image.license,
    p_credit_url: image.creditUrl,
    p_sort_order: image.sortOrder,
  });

  if (error) {
    throw error;
  }
}

export async function deleteAdminTrailImage(image) {
  const client = requireSupabaseClient();
  const imageId = typeof image === 'object' ? image.id : image;
  const storagePath =
    typeof image === 'object' ? getPublicStoragePath(image.filePath ?? image.src, 'mountain-images') : null;
  const { error } = await client.rpc('admin_delete_trail_image', {
    p_image_id: imageId,
  });

  if (error) {
    throw error;
  }

  if (storagePath) {
    await client.storage.from('mountain-images').remove([storagePath]);
  }
}

export async function getLeaderboard({
  timeframe = 'all_time',
  metric = 'points',
  limit = 20,
  offset = 0,
  search = '',
} = {}) {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('get_leaderboard', {
    p_timeframe: timeframe,
    p_metric: metric,
    p_limit: limit,
    p_offset: offset,
    p_search: search.trim() || null,
  });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function getMyLeaderboardPosition({ timeframe = 'all_time', metric = 'points' } = {}) {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('get_my_leaderboard_position', {
    p_timeframe: timeframe,
    p_metric: metric,
  });

  if (error) {
    throw error;
  }

  return data?.[0] ?? null;
}

export async function getMyBadges() {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('get_my_badges');

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function acknowledgeMyBadges(badgeIds) {
  if (!badgeIds?.length) {
    return;
  }

  const client = requireSupabaseClient();
  const { error } = await client.rpc('acknowledge_my_badges', {
    p_badge_ids: badgeIds,
  });

  if (error) {
    throw error;
  }
}

export async function getUserCheckIns(userId) {
  const client = requireSupabaseClient();
  const { data, error } = await client
    .from('check_ins')
    .select(
      `
        id,
        mountain_id,
        trail_id,
        checked_in_at,
        check_in_day,
        points,
        status,
        mountains(name, slug, region, height_meters, difficulty, hero_image_path),
        trails(name, slug)
      `,
    )
    .eq('user_id', userId)
    .order('checked_in_at', { ascending: false });

  if (error) {
    throw error;
  }

  return data;
}

export async function getTodayCheckInForMountain({ userId, mountainId }) {
  const today = new Date().toISOString().slice(0, 10);
  const client = requireSupabaseClient();
  const { data, error } = await client
    .from('check_ins')
    .select('id, checked_in_at, check_in_day, points')
    .eq('user_id', userId)
    .eq('mountain_id', mountainId)
    .eq('check_in_day', today)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

export async function createMountainCheckIn({ mountainId, trailId, location }) {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('create_mountain_check_in', {
    p_mountain_id: mountainId,
    p_trail_id: trailId ?? null,
    p_note: null,
    p_lat: location?.lat ?? null,
    p_lng: location?.lng ?? null,
    p_accuracy: location?.accuracy ?? null,
  });

  if (error) {
    throw error;
  }

  return data;
}

export async function getCommentsForTrail(trailId) {
  const client = requireSupabaseClient();
  const { data, error } = await client
    .from('comments')
    .select(
      'id, user_id, mountain_id, trail_id, body, status, visibility_status, created_at, profiles(display_name, avatar_url)',
    )
    .eq('trail_id', trailId)
    .eq('status', 'approved')
    .eq('visibility_status', 'published')
    .order('created_at', { ascending: true });

  if (error) {
    throw error;
  }

  return data;
}

export async function createTrailComment({ mountainId, trailId, body }) {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('create_trail_comment', {
    p_mountain_id: mountainId,
    p_trail_id: trailId,
    p_body: body.trim(),
  });

  if (error) {
    throw error;
  }

  return data;
}

export async function getUserComments(userId, { limit = 12 } = {}) {
  const client = requireSupabaseClient();
  const { data, error } = await client
    .from('comments')
    .select(
      `
        id,
        body,
        status,
        visibility_status,
        deleted_at,
        created_at,
        mountain_id,
        trail_id,
        mountains(name, slug),
        trails(name, slug)
      `,
    )
    .eq('user_id', userId)
    .is('deleted_at', null)
    .eq('visibility_status', 'published')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    throw error;
  }

  return data;
}

export async function createUserHike(hike) {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('create_hike_recommendation', {
    p_title: hike.title,
    p_body: hike.body ?? null,
    p_difficulty: hike.difficulty,
  });

  if (error) {
    throw error;
  }

  return data;
}

export async function getUserHikes(userId) {
  const client = requireSupabaseClient();
  const { data, error } = await client
    .from('user_hikes')
    .select('id, title, body, difficulty, status, removal_requested_at, removed_at, created_at')
    .eq('user_id', userId)
    .is('removed_at', null)
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return data;
}

export async function deleteOwnComment(commentId) {
  const client = requireSupabaseClient();
  const { error } = await client.rpc('delete_own_comment', { p_comment_id: commentId });

  if (error) {
    throw error;
  }
}

export async function withdrawHikeRecommendation(hikeId) {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('withdraw_hike_recommendation', { p_hike_id: hikeId });

  if (error) {
    throw error;
  }

  return data;
}

export async function reportContent({ contentType, targetId, reason, details }) {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('submit_content_report', {
    p_content_type: contentType,
    p_target_id: targetId,
    p_reason: reason,
    p_details: details?.trim() || null,
  });

  if (error) {
    throw error;
  }

  return data;
}

export async function submitRouteCorrection(correction) {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('submit_route_correction', {
    p_trail_id: correction.trailId,
    p_category: correction.category,
    p_affected_section: correction.affectedSection?.trim() || null,
    p_details: correction.details.trim(),
    p_source_url: correction.sourceUrl?.trim() || null,
    p_observed_on: correction.observedOn || null,
  });

  if (error) {
    throw error;
  }

  return data;
}

export async function deleteMyAccount(confirmation) {
  const client = requireSupabaseClient();
  const { error } = await client.rpc('delete_my_account', { p_confirmation: confirmation });

  if (error) {
    throw error;
  }
}

export async function getAdminModerationQueues() {
  const client = requireSupabaseClient();
  const [reportsResult, hikesResult, correctionsResult] = await Promise.all([
    client.from('admin_comment_report_queue').select('*').order('reported_at', { ascending: true }),
    client.from('admin_user_hike_queue').select('*').order('created_at', { ascending: true }),
    client.from('admin_route_correction_queue').select('*').order('created_at', { ascending: true }),
  ]);

  const failedResult = [reportsResult, hikesResult, correctionsResult].find((result) => result.error);

  if (failedResult?.error) {
    throw failedResult.error;
  }

  return {
    reports: reportsResult.data ?? [],
    hikes: hikesResult.data ?? [],
    corrections: correctionsResult.data ?? [],
  };
}

export async function moderateAdminComment({ commentId, reportId, action, publicReason, internalNote }) {
  const client = requireSupabaseClient();
  const { error } = await client.rpc('admin_moderate_comment', {
    p_comment_id: commentId,
    p_report_id: reportId ?? null,
    p_action: action,
    p_public_reason: publicReason?.trim() || null,
    p_internal_note: internalNote?.trim() || null,
  });

  if (error) {
    throw error;
  }
}

export async function moderateAdminHikeRecommendation({ hikeId, action, note }) {
  const client = requireSupabaseClient();
  const { error } = await client.rpc('admin_moderate_hike_recommendation', {
    p_hike_id: hikeId,
    p_action: action,
    p_note: note?.trim() || null,
  });

  if (error) {
    throw error;
  }
}

export async function reviewAdminRouteCorrection({ correctionId, action, note }) {
  const client = requireSupabaseClient();
  const { error } = await client.rpc('admin_review_route_correction', {
    p_correction_id: correctionId,
    p_action: action,
    p_resolution_note: note?.trim() || null,
  });

  if (error) {
    throw error;
  }
}

export async function updateAdminRouteReview(review) {
  const client = requireSupabaseClient();
  const { error } = await client.rpc('admin_update_route_review', {
    p_trail_id: review.trailId,
    p_review_status: review.reviewStatus,
    p_last_reviewed_at: review.lastReviewedAt || null,
    p_reviewed_by: review.reviewedBy?.trim() || null,
    p_next_review_due: review.nextReviewDue || null,
  });

  if (error) {
    throw error;
  }
}
