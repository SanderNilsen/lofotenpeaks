const MAX_GPX_ROUTE_POINTS = 50000;

export function parseGpxCoordinate(value, min, max) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error('The GPX file contains a route point without valid latitude or longitude.');
  }
  const coordinate = Number(value);
  if (!Number.isFinite(coordinate) || coordinate < min || coordinate > max) {
    throw new Error('The GPX file contains a route point without valid latitude or longitude.');
  }
  return coordinate;
}

export function parseGpxToLineString(gpxText) {
  const document = new DOMParser().parseFromString(gpxText, 'application/xml');
  const parserError = document.querySelector('parsererror');

  if (parserError) {
    throw new Error('The GPX file could not be parsed. Check that it is a valid .gpx file.');
  }

  const trackPoints = [...document.querySelectorAll('trkpt')];
  const routePoints = [...document.querySelectorAll('rtept')];
  const points = trackPoints.length > 0 ? trackPoints : routePoints;

  if (points.length < 2) {
    throw new Error('The GPX file needs at least two track or route points.');
  }

  if (points.length > MAX_GPX_ROUTE_POINTS) {
    throw new Error(`The GPX file contains more than ${MAX_GPX_ROUTE_POINTS.toLocaleString('en-US')} route points.`);
  }

  const coordinates = points.map((point) => {
    const lat = parseGpxCoordinate(point.getAttribute('lat'), -90, 90);
    const lng = parseGpxCoordinate(point.getAttribute('lon'), -180, 180);

    return [lng, lat];
  });

  return {
    type: 'LineString',
    coordinates,
  };
}

export function getRoutePointCount(routeGeoJson) {
  return Array.isArray(routeGeoJson?.coordinates) ? routeGeoJson.coordinates.length : 0;
}
