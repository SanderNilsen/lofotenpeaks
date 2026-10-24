import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchLocationWeather, loadLocationWeather } from '../src/lib/weather.js';

const location = { id: 'summit', name: 'Summit', latitude: 68, longitude: 14 };
const valid = {
  current: { temperature_2m: 0, apparent_temperature: -3, precipitation: 0, weather_code: 1, wind_speed_10m: 4, wind_gusts_10m: 7 },
  current_units: { temperature_2m: '°C', apparent_temperature: '°C', precipitation: 'mm', weather_code: 'wmo code', wind_speed_10m: 'm/s', wind_gusts_10m: 'm/s' },
};

test('valid weather preserves location and uses the cancellation signal', async (t) => {
  const controller = new AbortController();
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.signal, controller.signal);
    assert.equal(new URL(url).searchParams.get('wind_speed_unit'), 'ms');
    return { ok: true, json: async () => valid };
  });
  const result = await fetchLocationWeather(location, controller.signal);
  assert.equal(result.current.temperature_2m, 0);
  assert.equal(result.name, location.name);
});

test('rejects incomplete responses before rendering', async (t) => {
  for (const data of [{}, { current: null }, { ...valid, current_units: {} }, { ...valid, current: { ...valid.current, temperature_2m: null } }]) {
    const mock = t.mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => data }));
    await assert.rejects(fetchLocationWeather(location), /Invalid weather data/);
    mock.mock.restore();
  }
});

test('keeps successful locations when another request fails', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    if (new URL(url).searchParams.get('latitude') === '69') throw new Error('Network failure');
    return { ok: true, json: async () => valid };
  });
  const result = await loadLocationWeather([location, { ...location, id: 'other', latitude: 69 }]);
  assert.deepEqual(result.weather.map((item) => item.id), ['summit']);
  assert.equal(result.failedCount, 1);
});

test('reports total failure and HTTP errors without returning invalid weather', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => ({ ok: false }));
  assert.deepEqual(await loadLocationWeather([location]), { weather: [], failedCount: 1 });
});

test('cancelled requests settle without producing weather data', async (t) => {
  t.mock.method(globalThis, 'fetch', async (_url, { signal }) => {
    signal.throwIfAborted();
  });
  const controller = new AbortController();
  controller.abort();
  assert.deepEqual(await loadLocationWeather([location], controller.signal), { weather: [], failedCount: 1 });
});
