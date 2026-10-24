const WEATHER_FIELDS = [
  'temperature_2m', 'apparent_temperature', 'precipitation',
  'weather_code', 'wind_speed_10m', 'wind_gusts_10m',
];

export async function fetchLocationWeather(location, signal) {
  const params = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    current: WEATHER_FIELDS.join(','),
    timezone: 'Europe/Oslo',
    wind_speed_unit: 'ms',
  });
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, { signal });
  if (!response.ok) throw new Error(`Weather request failed for ${location.name}`);

  const data = await response.json();
  if (!data.current || !data.current_units || WEATHER_FIELDS.some((field) =>
    !Number.isFinite(data.current[field]) || typeof data.current_units[field] !== 'string'
  )) {
    throw new Error(`Invalid weather data for ${location.name}`);
  }
  return { ...location, current: data.current, currentUnits: data.current_units };
}

export async function loadLocationWeather(locations, signal) {
  const results = await Promise.allSettled(locations.map((location) => fetchLocationWeather(location, signal)));
  return {
    weather: results.filter((result) => result.status === 'fulfilled').map((result) => result.value),
    failedCount: results.filter((result) => result.status === 'rejected').length,
  };
}
