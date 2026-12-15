import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { en } from '../src/i18n/en.js';
import { nb } from '../src/i18n/nb.js';
import { getLocalizedPath } from '../src/i18n/config.js';
import { guideFacts, getMountainSeo, mountainEntity } from '../src/features/mountains/mountainSeo.js';
import { publishedCollections } from '../src/features/mountains/collections.js';
import { searchReferrer } from '../src/lib/cookieConsent.js';

const translate =
  (dictionary) =>
  (key, values = {}) =>
    key
      .split('.')
      .reduce((value, part) => value[part], dictionary)
      .replace(/\{(\w+)\}/g, (_, name) => values[name]);
const peak = { slug: 'test', name: 'Test', heightMeters: 540, coordinates: { lat: 68, lng: 14 } };
const hike = {
  lengthKm: 3.5,
  elevationGainMeters: 317,
  difficulty: 'hard',
  estimatedDuration: '2 h',
  summary: 'A ridge.',
};

test('metadata respects overrides and includes the mountain name', () => {
  const seo = getMountainSeo(peak, hike, translate(en));
  assert.match(seo.title, /Test Hike in Lofoten/);
  assert.match(seo.description, /Test route in Lofoten covers 3.5 km with 317 m of ascent/);
  assert.equal(seo.canonicalPath, '/mountains/test');
  assert.equal(getMountainSeo(peak, { ...hike, seoTitle: 'Norsk' }, translate(nb)).title, 'Norsk');
  assert.equal(
    getMountainSeo(peak, { editorial: { description: 'Custom' } }, translate(en)).description,
    'Custom',
  );
});

test('localized summaries, questions and schema omit unsupported facts', () => {
  const facts = guideFacts(peak, hike, translate(nb), 'nb-NO');
  assert.match(facts.summary, /3,5 km · 317 m stigning/);
  assert.doesNotMatch(facts.summary, /tur.retur/i);
  assert.equal(facts.faq.length, 2);
  assert.equal(mountainEntity(peak).geo.elevation, 540);
  assert.equal(mountainEntity({}).geo, undefined);
  assert.deepEqual(guideFacts({ name: 'Test' }, {}, translate(en)), { sentence: '', summary: '', faq: [] });
  assert.deepEqual(
    guideFacts(
      peak,
      {
        editorial: {
          faq: [
            ['Q', 'A'],
            ['', null],
          ],
        },
      },
      translate(en),
    ).faq,
    [['Q', 'A']],
  );
});

test('collection thresholds, primary routes, overlapping selections and language paths', () => {
  const mountains = [1, 2, 3, 4].map((id) => ({ id, slug: 'peak-' + id, region: 'Austvågøy, Vågan' }));
  const trails = mountains.map(({ id }) => ({ mountainId: id, ...hike }));
  const live = () => publishedCollections({ mountains, trails }).map(({ rule }) => rule.en[0]);
  assert.deepEqual(live(), ['challenging-hikes-lofoten']);
  trails[0].lengthKm = null;
  assert.ok(live().includes('short-hikes-lofoten'));
  trails[1].published = false;
  assert.ok(!live().includes('short-hikes-lofoten'));
  mountains[2].published = false;
  assert.deepEqual(live(), []);
  const path = '/en/guides/short-hikes-lofoten';
  assert.equal(getLocalizedPath(path, 'nb'), '/turer/korte-fjellturer-lofoten');
  assert.equal(getLocalizedPath(getLocalizedPath(path, 'nb'), 'en'), path);
});

test('robots keeps wildcard access and canonical sitemap without training overrides', () => {
  const robots = readFileSync('public/robots.txt', 'utf8');
  assert.match(robots, /User-agent: \*\s+Allow: \/\s+Sitemap: https:\/\/lofotenpeaks\.no\/sitemap\.xml/);
  assert.doesNotMatch(robots, /GPTBot|Google-Extended/);
});

test('analytics source allows only expected hosts and excludes paths and queries', () => {
  assert.equal(searchReferrer('https://www.bing.com/search?q=test'), 'bing.com');
  assert.equal(searchReferrer('https://chatgpt.com/abc'), 'chatgpt.com');
  assert.equal(searchReferrer('https://notchatgpt.com'), undefined);
  assert.equal(searchReferrer(''), undefined);
});
