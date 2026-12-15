export function formatDistance(kilometers, locale = 'en-US') {
  if (kilometers == null) return '—';
  return `${kilometers.toLocaleString(locale, { maximumFractionDigits: 1 })} km`;
}

export function formatElevation(meters, locale = 'en-US') {
  if (meters == null) return '—';
  return `${meters.toLocaleString(locale)} m`;
}
