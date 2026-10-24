import test from 'node:test';
import assert from 'node:assert/strict';
import { parseGpxCoordinate } from '../src/lib/gpx.js';

test('rejects missing, blank, nonnumeric and out-of-range GPX coordinates', () => {
  for (const value of [null, undefined, '', ' ', '\n\t', 'north', 'NaN', 'Infinity', '90.1', '-90.1']) {
    assert.throws(() => parseGpxCoordinate(value, -90, 90), /valid latitude or longitude/);
  }
  assert.throws(() => parseGpxCoordinate('180.1', -180, 180));
});

test('preserves zero, negative values, decimals and coordinate boundaries', () => {
  for (const [value, expected] of [['0', 0], ['-90', -90], ['90', 90], [' 68.234 ', 68.234]]) {
    assert.equal(parseGpxCoordinate(value, -90, 90), expected);
  }
  assert.equal(parseGpxCoordinate('-180', -180, 180), -180);
  assert.equal(parseGpxCoordinate('180', -180, 180), 180);
});
