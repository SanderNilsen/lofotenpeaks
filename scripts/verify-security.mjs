import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getGuidePath, getSafeHttpUrl, isSafeGuideSlug } from '../src/lib/urlSafety.js';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PUBLIC_HTACCESS = resolve(ROOT, 'public/.htaccess');
const DIST_HTACCESS = resolve(ROOT, 'dist/.htaccess');

function getHeaderValue(source, name) {
  const match = source.match(new RegExp(`Header always set ${name} "([^"]+)"`));
  assert.ok(match, `Missing ${name} header`);
  return match[1];
}

function parseCsp(value) {
  return new Map(
    value.split(';').map((part) => {
      const [name, ...tokens] = part.trim().split(/\s+/);
      return [name, tokens];
    }),
  );
}

async function collectSourceFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(entries.map(async (entry) => {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) return collectSourceFiles(path);
    return ['.js', '.jsx'].includes(extname(entry.name)) ? [path] : [];
  }));
  return files.flat();
}

const htaccess = await readFile(PUBLIC_HTACCESS, 'utf8');
for (const header of [
  'Strict-Transport-Security',
  'X-Content-Type-Options',
  'Referrer-Policy',
  'Permissions-Policy',
  'X-Frame-Options',
  'Content-Security-Policy',
]) {
  getHeaderValue(htaccess, header);
}

assert.match(htaccess, /RewriteCond %\{HTTP_HOST\} !\^lofotenpeaks\\\.no\$/);
assert.match(htaccess, /RewriteCond %\{HTTPS\} !=on/);
assert.match(htaccess, /https:\/\/lofotenpeaks\.no%\{REQUEST_URI\}/);
assert.equal(getHeaderValue(htaccess, 'X-Content-Type-Options'), 'nosniff');
assert.equal(getHeaderValue(htaccess, 'X-Frame-Options'), 'DENY');
assert.equal(getHeaderValue(htaccess, 'Referrer-Policy'), 'strict-origin-when-cross-origin');
assert.equal(getHeaderValue(htaccess, 'Permissions-Policy'), 'camera=(), microphone=(), geolocation=(self)');

const cspValue = getHeaderValue(htaccess, 'Content-Security-Policy');
const csp = parseCsp(cspValue);
assert.deepEqual(csp.get('default-src'), ["'self'"]);
assert.deepEqual(csp.get('base-uri'), ["'self'"]);
assert.deepEqual(csp.get('object-src'), ["'none'"]);
assert.deepEqual(csp.get('frame-ancestors'), ["'none'"]);
assert.ok(csp.get('style-src')?.includes("'unsafe-inline'"), 'Runtime map/component styles require inline CSS');
assert.ok(!csp.get('script-src')?.includes("'unsafe-inline'"), 'Inline scripts must remain blocked');
assert.ok(!csp.get('script-src')?.includes("'unsafe-eval'"), 'eval must remain blocked');
assert.ok(csp.get('script-src')?.includes('https://www.googletagmanager.com'));
assert.ok(csp.get('img-src')?.includes('https://*.tile.openstreetmap.org'));
assert.ok(csp.get('connect-src')?.includes('https://api.open-meteo.com'));
assert.ok(csp.get('connect-src')?.includes('https://pmzruglzirthmimciofj.supabase.co'));
assert.ok(!cspValue.includes('*.supabase.co'), 'CSP must not trust unrelated Supabase tenants');
assert.ok(!cspValue.includes('wss:'), 'Realtime is not used and WebSocket access should remain closed');

assert.equal(getSafeHttpUrl('javascript:alert(1)'), '');
assert.equal(getSafeHttpUrl('data:text/html,unsafe'), '');
assert.equal(getSafeHttpUrl('https://user:secret@example.com/photo'), '');
assert.equal(getSafeHttpUrl('https://example.com/photo'), 'https://example.com/photo');
assert.ok(isSafeGuideSlug('reinebringen'));
assert.ok(!isSafeGuideSlug('../outside'));
assert.equal(getGuidePath('..\\evil'), '/mountains');

const dangerousDomSinks = /dangerouslySetInnerHTML|\.innerHTML\s*=|\.outerHTML\s*=|insertAdjacentHTML\s*\(|document\.write\s*\(/;
for (const path of await collectSourceFiles(resolve(ROOT, 'src'))) {
  const source = await readFile(path, 'utf8');
  assert.ok(!dangerousDomSinks.test(source), `Unsafe HTML sink found in ${path}`);
}

if (process.argv.includes('--dist')) {
  const builtHtaccess = await readFile(DIST_HTACCESS, 'utf8');
  assert.equal(builtHtaccess, htaccess, 'The production build did not preserve public/.htaccess');
}

console.log(`Security configuration verified${process.argv.includes('--dist') ? ' in source and dist' : ''}.`);
