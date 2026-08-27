import { getSafeHttpUrl, isSafeGuideSlug } from '../src/lib/urlSafety.js';

const projectUrl = process.env.VITE_SUPABASE_URL?.replace(/\/$/, '');
const publicKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!projectUrl || !publicKey) {
  throw new Error('VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are required.');
}

async function readRows(path) {
  const response = await fetch(`${projectUrl}/rest/v1/${path}`, {
    headers: {
      apikey: publicKey,
      Authorization: `Bearer ${publicKey}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Public-data audit request failed with HTTP ${response.status}.`);
  }

  return response.json();
}

function isValidRoute(route) {
  if (route == null) return true;
  if (route.type !== 'LineString' || !Array.isArray(route.coordinates)) return false;
  if (route.coordinates.length < 2 || route.coordinates.length > 50_000) return false;

  return route.coordinates.every((coordinate) => (
    Array.isArray(coordinate)
    && coordinate.length === 2
    && Number.isFinite(coordinate[0])
    && Number.isFinite(coordinate[1])
    && coordinate[0] >= -180
    && coordinate[0] <= 180
    && coordinate[1] >= -90
    && coordinate[1] <= 90
  ));
}

const [profiles, guides, images] = await Promise.all([
  readRows('profiles?select=bio,avatar_url'),
  readRows('mountain_guides?select=mountain_slug,trail_slug,route_geojson'),
  readRows('trail_images?select=alt,source,license,credit_url'),
]);

const findings = {
  profileBioLength: profiles.filter((row) => row.bio != null && row.bio.length > 280).length,
  profileAvatarUrl: profiles.filter((row) => row.avatar_url != null && !getSafeHttpUrl(row.avatar_url, 1000)).length,
  mountainSlug: guides.filter((row) => !isSafeGuideSlug(row.mountain_slug)).length,
  trailSlug: guides.filter((row) => row.trail_slug != null && !isSafeGuideSlug(row.trail_slug)).length,
  routeGeometry: guides.filter((row) => !isValidRoute(row.route_geojson)).length,
  imageAltLength: images.filter((row) => row.alt != null && row.alt.length > 500).length,
  imageSourceLength: images.filter((row) => row.source != null && row.source.length > 500).length,
  imageLicenseLength: images.filter((row) => row.license != null && row.license.length > 200).length,
  imageCreditUrl: images.filter((row) => row.credit_url != null && !getSafeHttpUrl(row.credit_url, 1000)).length,
};

const findingCount = Object.values(findings).reduce((total, count) => total + count, 0);
console.log(JSON.stringify({ checked: { profiles: profiles.length, guides: guides.length, images: images.length }, findings }));

if (findingCount > 0) {
  process.exitCode = 1;
}
