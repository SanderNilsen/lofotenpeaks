import { getRoutePointCount } from '../../lib/gpx.js';

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_GPX_SIZE_BYTES = 2 * 1024 * 1024;
const MIN_CHECK_IN_RADIUS_METERS = 25;
const MAX_CHECK_IN_RADIUS_METERS = 200;
const GUIDE_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const initialForm = {
  mountainId: '',
  trailId: '',
  published: true,
  name: '',
  slug: '',
  region: '',
  heightMeters: '',
  checkInRadiusMeters: '200',
  checkInPoints: '10',
  difficulty: 'moderate',
  summary: '',
  description: '',
  nbSummary: '',
  nbDescription: '',
  nbEstimatedDuration: '',
  nbRouteNote: '',
  nbParking: '',
  nbTrailhead: '',
  nbBestSeason: '',
  nbSuitableFor: '',
  nbGearNotes: '',
  nbAccess: '',
  nbBeforeYouGo: '',
  nbSafetyNotes: '',
  nbSeoTitle: '',
  nbSeoDescription: '',
  weatherLocationId: 'west-lofoten',
  summitLat: '',
  summitLng: '',
  lengthKm: '',
  elevationGainMeters: '',
  estimatedDuration: '',
  routeNote: '',
  parking: '',
  trailhead: '',
  bestSeason: '',
  suitableFor: '',
  gearNotes: '',
  access: '',
  beforeYouGo: '',
  safetyNotes: '',
  reviewStatus: 'unreviewed',
  lastReviewedAt: '',
  reviewedBy: '',
  nextReviewDue: '',
  heroImagePath: '',
};

const initialGalleryMeta = {
  alt: '',
  nbAlt: '',
  source: '',
  license: '',
  creditUrl: '',
};

function slugify(value) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/æ/g, 'ae')
    .replace(/ø/g, 'o')
    .replace(/å/g, 'a')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function toNumber(value) {
  return Number(String(value).replace(',', '.'));
}

function linesFromText(value) {
  return value
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean);
}

function textFromLines(value) {
  return Array.isArray(value) ? value.join('\n') : '';
}

function formValue(value) {
  return value === null || value === undefined ? '' : String(value);
}

function formFromGuide(guide) {
  const { mountain, trail } = guide;
  const norwegianMountain = guide.translations?.nb?.mountain;
  const norwegianTrail = guide.translations?.nb?.trail;

  return {
    mountainId: mountain.id,
    trailId: trail?.id ?? mountain.id,
    published: mountain.published ?? true,
    name: mountain.name,
    slug: mountain.slug,
    region: mountain.region,
    heightMeters: formValue(mountain.heightMeters),
    checkInRadiusMeters: formValue(mountain.checkInRadiusMeters ?? 200),
    checkInPoints: formValue(mountain.checkInPoints ?? 10),
    difficulty: mountain.difficulty ?? 'moderate',
    summary: mountain.summary ?? '',
    description: mountain.description ?? '',
    nbSummary: norwegianMountain?.summary ?? norwegianTrail?.summary ?? '',
    nbDescription: norwegianMountain?.description ?? norwegianTrail?.description ?? '',
    nbEstimatedDuration: norwegianTrail?.estimated_duration ?? '',
    nbRouteNote: norwegianTrail?.route_note ?? '',
    nbParking: norwegianTrail?.guide?.parking ?? '',
    nbTrailhead: norwegianTrail?.guide?.trailhead ?? '',
    nbBestSeason: norwegianTrail?.guide?.bestSeason ?? '',
    nbSuitableFor: norwegianTrail?.guide?.suitableFor ?? '',
    nbGearNotes: norwegianTrail?.guide?.gearNotes ?? '',
    nbAccess: norwegianTrail?.guide?.access ?? '',
    nbBeforeYouGo: textFromLines(norwegianTrail?.guide?.beforeYouGo),
    nbSafetyNotes: textFromLines(norwegianTrail?.safety_notes),
    nbSeoTitle: norwegianTrail?.seo_title ?? norwegianMountain?.seo_title ?? '',
    nbSeoDescription: norwegianTrail?.seo_description ?? norwegianMountain?.seo_description ?? '',
    weatherLocationId: mountain.weatherLocationId ?? 'west-lofoten',
    summitLat: formValue(mountain.coordinates?.lat),
    summitLng: formValue(mountain.coordinates?.lng),
    lengthKm: formValue(trail?.lengthKm),
    elevationGainMeters: formValue(trail?.elevationGainMeters),
    estimatedDuration: trail?.estimatedDuration ?? '',
    routeNote: trail?.routeNote ?? '',
    parking: trail?.guide?.parking ?? '',
    trailhead: trail?.guide?.trailhead ?? '',
    bestSeason: trail?.guide?.bestSeason ?? '',
    suitableFor: trail?.guide?.suitableFor ?? '',
    gearNotes: trail?.guide?.gearNotes ?? '',
    access: trail?.guide?.access ?? '',
    beforeYouGo: textFromLines(trail?.guide?.beforeYouGo),
    safetyNotes: textFromLines(trail?.safetyNotes),
    reviewStatus: trail?.reviewStatus ?? 'unreviewed',
    lastReviewedAt: trail?.lastReviewedAt ?? '',
    reviewedBy: trail?.reviewedBy ?? '',
    nextReviewDue: trail?.nextReviewDue ?? '',
    heroImagePath: mountain.heroImagePath ?? '',
  };
}

function galleryFromGuide(guide) {
  const norwegianAltByImageId = new Map(
    (guide.translations?.nb?.images ?? []).map((image) => [String(image.trailImageId), image.alt ?? '']),
  );

  return (guide.trail?.images ?? []).map((image, index) => ({
    id: image.id,
    src: image.src,
    filePath: image.filePath,
    alt: image.alt ?? '',
    nbAlt: norwegianAltByImageId.get(String(image.id)) ?? '',
    source: image.source ?? '',
    license: image.license ?? '',
    creditUrl: image.creditUrl ?? '',
    sortOrder: image.sortOrder ?? (index + 1) * 10,
  }));
}

function hasNorwegianTranslation(guide) {
  return Boolean(guide?.translations?.nb?.mountain || guide?.translations?.nb?.trail);
}

function isNorwegianTranslationComplete(guide) {
  const mountain = guide?.translations?.nb?.mountain;
  const trail = guide?.translations?.nb?.trail;

  return Boolean(
    mountain?.summary?.trim() &&
      mountain?.description?.trim() &&
      trail?.estimated_duration?.trim() &&
      Array.isArray(trail?.safety_notes) &&
      trail.safety_notes.length > 0,
  );
}

function hasNorwegianFormContent(form) {
  return [
    form.nbSummary,
    form.nbDescription,
    form.nbEstimatedDuration,
    form.nbRouteNote,
    form.nbParking,
    form.nbTrailhead,
    form.nbBestSeason,
    form.nbSuitableFor,
    form.nbGearNotes,
    form.nbAccess,
    form.nbBeforeYouGo,
    form.nbSafetyNotes,
    form.nbSeoTitle,
    form.nbSeoDescription,
  ].some((value) => value.trim().length > 0);
}

function assertFileSize(file, maxBytes, label) {
  if (file.size > maxBytes) {
    throw new Error(`${label} must be smaller than ${Math.round(maxBytes / 1024 / 1024)} MB.`);
  }
}

function isValidCoordinate(value, min, max) {
  return Number.isFinite(value) && value >= min && value <= max;
}

function validateGuidePayload(payload) {
  if (!GUIDE_SLUG_PATTERN.test(payload.slug) || payload.slug.length > 80) {
    throw new Error('Use a slug of up to 80 lowercase letters, numbers, and single hyphens.');
  }

  if (!payload.heroImagePath) {
    throw new Error('Add at least one gallery image and choose a hero image before saving this guide.');
  }

  if (!Number.isFinite(payload.heightMeters) || payload.heightMeters <= 0) {
    throw new Error('Height must be a positive number.');
  }

  if (
    !Number.isFinite(payload.checkInRadiusMeters) ||
    payload.checkInRadiusMeters < MIN_CHECK_IN_RADIUS_METERS ||
    payload.checkInRadiusMeters > MAX_CHECK_IN_RADIUS_METERS
  ) {
    throw new Error(
      `Check-in radius must be between ${MIN_CHECK_IN_RADIUS_METERS} and ${MAX_CHECK_IN_RADIUS_METERS} meters.`,
    );
  }

  if (
    !Number.isInteger(payload.checkInPoints) ||
    payload.checkInPoints < 1 ||
    payload.checkInPoints > 1000
  ) {
    throw new Error('Check-in points must be a whole number between 1 and 1000.');
  }

  if (!Number.isFinite(payload.lengthKm) || payload.lengthKm <= 0) {
    throw new Error('Trail length must be a positive number.');
  }

  if (!Number.isFinite(payload.elevationGainMeters) || payload.elevationGainMeters < 0) {
    throw new Error('Elevation gain must be zero or higher.');
  }

  if (!isValidCoordinate(payload.summitLat, -90, 90)) {
    throw new Error('Summit latitude must be between -90 and 90.');
  }

  if (!isValidCoordinate(payload.summitLng, -180, 180)) {
    throw new Error('Summit longitude must be between -180 and 180.');
  }

  if (payload.safetyNotes.length === 0) {
    throw new Error('Add at least one safety note.');
  }

  if (payload.reviewStatus === 'reviewed' && !payload.lastReviewedAt) {
    throw new Error('Add the route review date before marking this guide as reviewed.');
  }
}

function getStorageFileName(path) {
  return path?.split('/').filter(Boolean).pop() ?? '';
}

function getImageReference(image) {
  return image?.filePath || image?.src || '';
}

function imageMatchesPath(image, path) {
  return Boolean(path && (image?.filePath === path || image?.src === path));
}

function getSavedGpxStatus(guide) {
  const routePointCount = getRoutePointCount(guide?.trail?.routeGeojson);

  if (guide?.trail?.gpxStoragePath) {
    return {
      type: 'success',
      message: `${routePointCount || 'Saved'} route points are connected from ${getStorageFileName(
        guide.trail.gpxStoragePath,
      )}.`,
    };
  }

  return guide?.trail?.routeGeojson
    ? {
        type: 'success',
        message: `${routePointCount} saved route points are connected to this guide.`,
      }
    : { type: 'idle', message: '' };
}

export { MAX_IMAGE_SIZE_BYTES, MAX_GPX_SIZE_BYTES, MIN_CHECK_IN_RADIUS_METERS, MAX_CHECK_IN_RADIUS_METERS, GUIDE_SLUG_PATTERN, initialForm, initialGalleryMeta, slugify, toNumber, linesFromText, textFromLines, formValue, formFromGuide, galleryFromGuide, hasNorwegianTranslation, isNorwegianTranslationComplete, hasNorwegianFormContent, assertFileSize, isValidCoordinate, validateGuidePayload, getStorageFileName, getImageReference, imageMatchesPath, getSavedGpxStatus };
