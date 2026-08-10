export function formatDistance(kilometers, locale = 'en-US') {
  return `${kilometers.toLocaleString(locale, { maximumFractionDigits: 1 })} km`;
}

export function formatElevation(meters, locale = 'en-US') {
  return `${meters.toLocaleString(locale)} m`;
}

export function titleCase(value) {
  return value.replace(/\b\w/g, (letter) => letter.toUpperCase());
}
