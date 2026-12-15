import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { access, cp, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createServer as createTcpServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const php = process.env.PHP_BIN || 'php';
const phpCheck = spawnSync(php, ['-r', 'exit(PHP_VERSION_ID >= 80100 && extension_loaded("curl") ? 0 : 1);'], { encoding: 'utf8' });
if (phpCheck.error || phpCheck.status !== 0) {
  throw new Error('SEO verification requires PHP 8.1+ with the cURL extension. Install/enable it or set PHP_BIN to an existing PHP executable.');
}
try {
  await access(join(root, 'dist', 'mountain.php'));
  await access(join(root, 'dist', '_server', 'config.json'));
} catch {
  throw new Error('Build the site first with npm run build; SEO verification exercises the deployable dist files.');
}

const testKey = 'public-anonymous-seo-test-key';
const slug = `seo-test-${randomUUID()}`;
const requests = [];
const translations = new Map();
let backendFailure = false;
let malformedBackend = false;
let missingTranslationSchema = false;
let restRowCap = 1000;

function guide(guideSlug, overrides = {}) {
  return {
    mountain_id: `mountain-${guideSlug}`,
    mountain_slug: guideSlug,
    mountain_name: 'SEO Test Peak',
    mountain_summary: 'A mountain above the Lofoten coast.',
    mountain_description: 'The mountain has wide views across the islands.',
    mountain_published: true,
    mountain_difficulty: 'moderate',
    region: 'Austvågøya, Lofoten',
    height_meters: 543,
    summit_lat: 68.2,
    summit_lng: 14.3,
    hero_image_path: '/images/homebanner-900.jpg',
    trail_id: `trail-${guideSlug}`,
    trail_slug: `route-${guideSlug}`,
    trail_name: 'SEO Test Peak',
    trail_summary: 'Follow a coastal ridge with views of the islands.',
    trail_description: 'Walk from the marked parking area. Follow the ridge to the summit.',
    trail_published: true,
    trail_difficulty: 'moderate',
    length_km: 5.2,
    elevation_gain_meters: 543,
    estimated_duration: '3–4 hours',
    route_note: 'Keep to the marked path.',
    safety_notes: ['Exposed sections require care.'],
    guide: { parking: 'Use the signed parking area.', bestSeason: 'June to September', beforeYouGo: ['Check the weather.'] },
    images: [{ id: 1, filePath: '/images/homebanner-900.jpg', alt: 'The summit above the sea' }],
    ...overrides,
  };
}

const rows = [guide(slug), guide('unpublished-test', { mountain_published: false })];
translations.set(`mountain-${slug}`, { mountain_id: `mountain-${slug}`, locale: 'nb', summary: 'Fjell med utsikt over Lofoten.', description: 'Fra fjellet ser du øyene.' });
translations.set(`trail-${slug}`, {
  trail_id: `trail-${slug}`, locale: 'nb',
  summary: 'Følg ryggen med utsikt over øyene.',
  description: 'Gå fra den merkede parkeringsplassen og følg ryggen til toppen.',
  estimated_duration: '3–4 timer', seo_title: 'Norsk fjelltur med utsikt',
  seo_description: 'Planlegg en norsk fjelltur med utsikt over Lofoten.',
  guide: { parking: 'Bruk den merkede parkeringsplassen.' }, safety_notes: ['Vær forsiktig i utsatte partier.'],
});

function filterRows(values, searchParams) {
  return values.filter((value) => [...searchParams].every(([field, filter]) => {
    if (['select', 'order', 'limit', 'offset'].includes(field)) return true;
    if (filter === 'not.is.null') return value[field] != null;
    if (filter.startsWith('eq.')) return String(value[field]) === filter.slice(3);
    if (filter.startsWith('in.(')) return filter.slice(4, -1).split(',').map((item) => item.replace(/^"|"$/g, '')).includes(String(value[field]));
    throw new Error(`Unexpected REST filter: ${field}=${filter}`);
  }));
}

const mock = createServer((request, response) => {
  const url = new URL(request.url, 'http://localhost');
  requests.push({ path: url.pathname, params: url.searchParams, headers: request.headers });
  response.setHeader('Content-Type', 'application/json');
  if (request.headers.apikey !== testKey || request.headers.authorization !== `Bearer ${testKey}`) {
    response.writeHead(401).end(JSON.stringify({ message: 'Anonymous credentials required' }));
    return;
  }
  if (backendFailure) {
    response.writeHead(500).end(JSON.stringify({ message: 'Fixture backend failure' }));
    return;
  }
  if (malformedBackend) {
    response.end('not valid JSON');
    return;
  }
  try {
    const table = url.pathname.replace('/rest/v1/', '');
    let values;
    if (table === 'mountain_guides') {
      // Mirror the existing public view: unpublished mountains are invisible;
      // unpublished trails are left-joined as a mountain without a route.
      values = rows.filter((row) => row.mountain_published).map((row) => {
        if (row.trail_published !== false) return row;
        const mountainOnly = { ...row, images: [], guide: null, safety_notes: null };
        for (const field of Object.keys(mountainOnly)) if (field.startsWith('trail_')) mountainOnly[field] = null;
        for (const field of ['length_km', 'elevation_gain_meters', 'estimated_duration', 'route_note']) mountainOnly[field] = null;
        return mountainOnly;
      });
    } else if (['mountain_translations', 'trail_translations', 'trail_image_translations'].includes(table)) {
      if (missingTranslationSchema) {
        response.writeHead(404).end(JSON.stringify({ code: 'PGRST205', message: 'Translation table is absent' }));
        return;
      }
      const field = { mountain_translations: 'mountain_id', trail_translations: 'trail_id', trail_image_translations: 'trail_image_id' }[table];
      values = [...translations.values()].filter((translation) => field in translation);
    } else {
      throw new Error(`Unexpected REST table ${table}; only public guide data should be queried`);
    }
    values = filterRows(values, url.searchParams);
    if (url.searchParams.has('order')) {
      const fields = url.searchParams.get('order').split(',').map((field) => field.split('.')[0]);
      values.sort((left, right) => {
        for (const field of fields) {
          const result = String(left[field]).localeCompare(String(right[field]));
          if (result) return result;
        }
        return 0;
      });
    }
    const offset = Number(url.searchParams.get('offset') || 0);
    const limit = Math.min(Number(url.searchParams.get('limit') || 1000), restRowCap);
    values = values.slice(offset, offset + limit);
    const selection = url.searchParams.get('select');
    if (selection && selection !== '*') values = values.map((value) => Object.fromEntries(
      selection.split(',').map((field) => field === 'editorial:guide->editorial'
        ? ['editorial', value.guide?.editorial] : [field, value[field]]),
    ));
    response.end(JSON.stringify(values));
  } catch (error) {
    response.writeHead(400).end(JSON.stringify({ message: error.message }));
  }
});

let directory;
let child;
let phpOutput = '';

async function freePort() {
  const server = createTcpServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return port;
}

function visibleMarkup(html) {
  return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
}

function assertNoIndex(response, html) {
  assert.match(`${response.headers.get('x-robots-tag') || ''} ${html}`, /noindex/i);
}

try {
  mock.listen(0, '127.0.0.1');
  await once(mock, 'listening');
  directory = await mkdtemp(join(tmpdir(), 'lofoten-seo-'));
  const docroot = join(directory, 'dist');
  await cp(join(root, 'dist'), docroot, { recursive: true });
  await writeFile(join(docroot, '_server', 'config.json'), JSON.stringify({ supabaseUrl: `http://127.0.0.1:${mock.address().port}`, anonKey: testKey }));
  const port = await freePort();
  const origin = `http://127.0.0.1:${port}`;
  child = spawn(php, ['-S', `127.0.0.1:${port}`, '-t', docroot, join(root, 'scripts', 'php-router.php')], { stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.on('data', (data) => { phpOutput += data; });
  child.stderr.on('data', (data) => { phpOutput += data; });
  let ready = false;
  for (let attempt = 0; attempt < 50; attempt += 1) {
    if (child.exitCode !== null) throw new Error(`PHP server failed to start:\n${phpOutput}`);
    try {
      if ((await fetch(origin)).ok) { ready = true; break; }
    } catch { /* The PHP listener is still starting. */ }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.ok(ready, `PHP server did not start:\n${phpOutput}`);
  const get = (path, options = {}) => fetch(`${origin}${path}`, { redirect: 'manual', ...options });

  rows[0].guide.editorial = { en: { modified: '2025-01-02' }, nb: { modified: '2025-02-30' } };
  rows[0].reviewed_by = 'internal-fixture-reviewer';
  rows[0].gpx_storage_path = 'internal-fixture-path';
  const dated = await (await get('/sitemap.xml')).text();
  assert.equal((dated.match(/<lastmod>/g) || []).length, 1);
  assert.ok(dated.includes('/en/mountains/' + slug + '</loc><lastmod>2025-01-02</lastmod>'));
  const robots = await get('/robots.txt');
  assert.equal(robots.status, 200);
  assert.match(robots.headers.get('content-type'), /text\/plain/);
  assert.match(await robots.text(), /Sitemap: https:\/\/lofotenpeaks\.no\/sitemap.xml/);
  for (const path of ['/', '/en/', '/mountains', '/en/mountains', '/map', '/en/map']) {
    const page = await get(path + '?utm_source=test');
    assert.equal(page.status, 200);
    const raw = await page.text();
    assert.ok(raw.includes(`rel="canonical" href="https://lofotenpeaks.no${path}"`));
    assert.ok(visibleMarkup(raw).includes(`/mountains/${slug}`));
    assert.ok(!raw.includes('unpublished-test'));
    assert.ok(!raw.includes('route_geojson'));
  }
  for (const path of ['/terms', '/en/terms', '/privacy', '/en/community/guidelines', '/leaderboard', '/en/community']) {
    const raw = visibleMarkup(await (await get(path)).text());
    assert.match(raw, /<h1/);
    if (path.endsWith('terms')) assert.match(raw, /id="hiking-safety"/);
  }
  for (const path of ['/admin', '/account', '/en/account', '/community/new']) {
    const page = await get(path);
    assertNoIndex(page, await page.text());
  }
  const collection = '/en/guides/moderate-hikes-lofoten';
  assert.equal((await get(collection)).status, 404);
  rows.push(guide('second-peak'), guide('third-peak'));
  const rawCollection = await (await get(collection)).text();
  assert.match(visibleMarkup(rawCollection), /<table>/);
  assert.match(rawCollection, /hreflang="nb" href="https:\/\/lofotenpeaks.no\/turer\/middels-krevende-fjellturer-lofoten"/);
  assert.ok((await (await get('/turer/middels-krevende-fjellturer-lofoten')).text()).includes('hreflang="en" href="https://lofotenpeaks.no' + collection + '"'));
  for (const feed of ['/llms.txt', '/sitemap.xml']) {
    const text = await (await get(feed)).text();
    assert.ok(text.includes(collection));
    assert.doesNotMatch(text, /unpublished-test|\/admin|\/account|private/);
  }
  rows.pop();
  rows.pop();
  assert.equal((await get(collection)).status, 404);
  assert.ok(!(await (await get('/sitemap.xml')).text()).includes(collection));

  let response = await get(`/en/mountains/${slug}`);
  let html = await response.text();
  assert.equal(response.status, 200, html);
  assert.match(response.headers.get('content-type'), /text\/html/);
  assert.match(html, /<html\b[^>]*lang="en"/);
  assert.match(html, /<title>SEO Test Peak Hike in Lofoten – Route, Map &amp; Difficulty \| Lofoten Peaks<\/title>/);
  assert.match(visibleMarkup(html), /<h1\b[^>]*>SEO Test Peak<\/h1>/);
  const schema = JSON.parse(html.match(/type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(schema.mainEntity['@type'], 'Mountain');
  assert.equal(schema.mainEntity.geo.elevation, 543);
  assert.equal(schema.breadcrumb.itemListElement[2].item, 'https://lofotenpeaks.no/en/mountains/' + slug);
  assert.match(visibleMarkup(html), /<details><summary>How long does the hike to SEO Test Peak take/);
  assert.ok(visibleMarkup(html).includes(rows[0].trail_description), 'Route description must be visible in the initial HTML');
  assert.ok(visibleMarkup(html).includes(rows[0].guide.parking), 'Planning details must be rendered');
  assert.ok(visibleMarkup(html).includes(rows[0].safety_notes[0]), 'Safety details must be rendered');
  assert.match(html, new RegExp(`<link\\b[^>]*rel="canonical"[^>]*href="https://lofotenpeaks\\.no/en/mountains/${slug}"`));
  assert.equal((html.match(/<title>/g) || []).length, 1, 'Only one title');
  assert.equal((html.match(/<meta\b[^>]*name="description"/g) || []).length, 1, 'Only one description');
  assert.match(html, /<meta\b[^>]*name="description"[^>]*The SEO Test Peak route in Lofoten covers 5.2 km with 543 m of ascent/);
  assert.ok(!html.includes('route-' + slug + '" rel="canonical"'));
  assert.ok(requests.some(({ params }) => params.get('mountain_slug') === `eq.${slug}`), 'Mountain must be fetched by the requested slug');
  const bootstrapMatch = html.match(/<script\b[^>]*id="mountain-page-data"[^>]*>([\s\S]*?)<\/script>/);
  assert.ok(bootstrapMatch, 'React must receive the data used for the initial HTML');
  const bootstrap = JSON.parse(bootstrapMatch[1]);
  assert.doesNotMatch(html, /internal-fixture/);
  assert.equal(bootstrap.slug, slug);
  assert.equal(bootstrap.locale, 'en');
  assert.equal(bootstrap.status, 200);
  assert.equal(bootstrap.rows[0].mountain_slug, slug);
  assert.ok(!html.includes(testKey), 'Server configuration must not be embedded in the response');

  response = await get(`/mountains/${slug}`);
  html = await response.text();
  assert.equal(response.status, 200, html);
  assert.match(html, /<html\b[^>]*lang="nb"/);
  assert.match(html, /<title>Norsk fjelltur med utsikt \| Lofoten Peaks<\/title>/);
  assert.ok(html.includes('Planlegg en norsk fjelltur med utsikt over Lofoten.'));
  assert.ok(visibleMarkup(html).includes('Gå fra den merkede parkeringsplassen'));
  assert.ok(visibleMarkup(html).includes('Bruk den merkede parkeringsplassen.'));
  assert.ok(requests.some(({ path, params }) => path.endsWith('/trail_translations') && params.get('locale') === 'eq.nb' && params.has('trail_id')), 'Translations must be scoped to the guide and locale');

  const mountainOnlySlug = `no-published-trail-${randomUUID()}`;
  rows.push(guide(mountainOnlySlug, { trail_published: false, mountain_description: 'Published mountain description without a published trail.' }));
  response = await get(`/en/mountains/${mountainOnlySlug}`);
  assert.equal(response.status, 200, 'Published mountains remain accessible when no trail is published');
  assert.ok(visibleMarkup(await response.text()).includes('Published mountain description without a published trail.'));

  for (const missing of ['/mountains/does-not-exist', '/en/mountains/does-not-exist', '/mountains/unpublished-test', '/mountains/bad_slug', '/mountains/nested/path', '/mountains/%3Cscript%3E']) {
    response = await get(missing);
    html = await response.text();
    assert.equal(response.status, 404, `${missing}: ${html}`);
    assertNoIndex(response, html);
  }

  response = await get(`/en/mountains/${slug}`, { method: 'HEAD' });
  assert.equal(response.status, 200);
  assert.equal(await response.text(), '');
  response = await get('/mountains/does-not-exist', { method: 'HEAD' });
  assert.equal(response.status, 404);
  assert.equal(await response.text(), '');
  response = await get(`/mountains/${slug}`, { method: 'POST' });
  assert.equal(response.status, 405);

  response = await get(`/trails/${rows[0].trail_slug}`);
  assert.ok([301, 308].includes(response.status), 'Legacy trail URLs need a permanent redirect');
  assert.ok(response.headers.get('location')?.endsWith(`/mountains/${slug}`));
  response = await get(`/en/trails/${rows[0].trail_slug}`);
  assert.ok([301, 308].includes(response.status));
  assert.ok(response.headers.get('location')?.endsWith(`/en/mountains/${slug}`));

  const unsafe = '</script><script>alert("seo-test")</script>';
  const unsafeSlug = `escape-${randomUUID()}`;
  rows.push(guide(unsafeSlug, { trail_summary: `Snow & "ice" ${unsafe}`, trail_description: unsafe, mountain_name: `Peak ${unsafe}`, trail_name: `Peak ${unsafe}` }));
  response = await get(`/en/mountains/${unsafeSlug}`);
  html = await response.text();
  assert.equal(response.status, 200, html);
  assert.ok(!html.includes(unsafe), 'Stored content must not break out of HTML or JSON script elements');
  assert.match(visibleMarkup(html), /&lt;\/script&gt;&lt;script&gt;alert\(/);
  for (const match of html.matchAll(/<script\b[^>]*type="application\/(?:ld\+)?json"[^>]*>([\s\S]*?)<\/script>/g)) {
    assert.doesNotThrow(() => JSON.parse(match[1]), 'Embedded structured/initial JSON must remain valid');
  }

  missingTranslationSchema = true;
  response = await get(`/mountains/${slug}`);
  assert.equal(response.status, 200, 'Missing optional translation tables should preserve the existing English-content fallback');
  assert.ok(visibleMarkup(await response.text()).includes(rows[0].trail_description));
  missingTranslationSchema = false;

  backendFailure = true;
  for (const path of [`/mountains/${slug}`, '/sitemap.xml']) {
    response = await get(path);
    html = await response.text();
    assert.equal(response.status, 503, `${path}: ${html}`);
    assertNoIndex(response, html);
  }
  backendFailure = false;
  malformedBackend = true;
  response = await get(`/mountains/${slug}`);
  assert.equal(response.status, 503, 'Invalid backend data must not become a successful or missing guide');
  malformedBackend = false;

  // Publishing, editing, and unpublishing happen after the build/server starts.
  const newSlug = `newly-published-${randomUUID()}`;
  rows.push(guide(newSlug, { trail_description: 'Newly published route from the admin panel.' }));
  response = await get(`/en/mountains/${newSlug}`);
  assert.equal(response.status, 200);
  assert.ok(visibleMarkup(await response.text()).includes('Newly published route from the admin panel.'));
  rows.at(-1).trail_description = 'Edited route from the admin panel.';
  assert.ok(visibleMarkup(await (await get(`/en/mountains/${newSlug}`)).text()).includes('Edited route from the admin panel.'));
  rows.push(...Array.from({ length: 1005 }, (_, index) => guide(`pagination-${String(index).padStart(4, '0')}`)));
  // Duplicate trails on one mountain must not duplicate canonical sitemap URLs.
  rows.push({ ...rows[0], trail_id: 'second-test-trail', trail_slug: 'second-test-route' });
  requests.length = 0;
  response = await get('/sitemap.xml');
  const sitemap = await response.text();
  assert.equal(response.status, 200, sitemap);
  assert.match(response.headers.get('content-type'), /(?:application|text)\/xml/);
  assert.ok(sitemap.includes(`/mountains/${newSlug}</loc>`));
  assert.ok(sitemap.includes('/mountains/pagination-1004</loc>'), 'Sitemap must include rows beyond the REST default 1000-row cap');
  assert.ok(sitemap.includes('/en/mountains/pagination-1004</loc>'));
  assert.ok(!sitemap.includes('/mountains/unpublished-test'));
  const locations = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
  assert.equal(new Set(locations).size, locations.length, 'Sitemap URLs must be unique');
  assert.ok(requests.some(({ params }) => Number(params.get('offset')) >= 1000), 'Sitemap must paginate the Supabase request');
  assert.ok(requests.every(({ headers }) => headers.apikey === testKey && headers.authorization === `Bearer ${testKey}`));

  for (const row of rows) if (row.mountain_slug === newSlug) row.mountain_published = false;
  response = await get(`/en/mountains/${newSlug}`);
  assert.equal(response.status, 404, 'Unpublishing must remove the live page without rebuilding');
  assert.ok(!(await (await get('/sitemap.xml')).text()).includes(`/mountains/${newSlug}`), 'Unpublishing must remove the sitemap URL without rebuilding');
  response = await get('/sitemap.xml', { method: 'HEAD' });
  assert.equal(response.status, 200);
  assert.equal(await response.text(), '');
  assert.equal((await get('/_server/config.json')).status, 404, 'Local preview must not expose server files');
  restRowCap = 125;
  response = await get('/sitemap.xml');
  assert.equal(response.status, 200);
  assert.ok((await response.text()).includes('/mountains/pagination-1004</loc>'), 'Pagination must handle a Supabase row cap smaller than the requested page size');
  requests.length = 0;
  response = await get(`/en/mountains/${slug}`, { headers: { Cookie: 'private-session=must-not-forward', Authorization: 'Bearer private-user-token' } });
  assert.equal(response.status, 200);
  assert.ok(requests.every(({ headers }) => !headers.cookie && headers.authorization === `Bearer ${testKey}`), 'Public rendering must never forward a visitor session to Supabase');

  console.log('Mountain SEO verification passed: initial HTML, metadata, locales, escaping, status codes, dynamic publishing, redirects, and paginated sitemap.');
} catch (error) {
  if (phpOutput) console.error(phpOutput.split('\n').slice(-12).join('\n'));
  throw error;
} finally {
  if (child && child.exitCode === null) {
    const exited = once(child, 'exit');
    child.kill('SIGTERM');
    await exited;
  }
  await new Promise((resolve) => mock.close(resolve));
  if (directory) await rm(directory, { recursive: true, force: true });
}
