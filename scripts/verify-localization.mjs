import { readdir, readFile } from 'node:fs/promises';
import { extname, join, relative } from 'node:path';
import { en } from '../src/i18n/en.js';
import { nb } from '../src/i18n/nb.js';

function flattenKeys(value, prefix = '', keys = []) {
  Object.entries(value).forEach(([key, child]) => {
    const path = prefix ? `${prefix}.${key}` : key;

    if (child && typeof child === 'object' && !Array.isArray(child)) {
      flattenKeys(child, path, keys);
    } else {
      keys.push(path);
    }
  });

  return keys;
}

function readKey(dictionary, key) {
  return key.split('.').reduce((value, segment) => value?.[segment], dictionary);
}

async function getSourceFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(entries.map(async (entry) => {
    const path = join(directory, entry.name);

    if (entry.isDirectory()) {
      return getSourceFiles(path);
    }

    return ['.js', '.jsx'].includes(extname(entry.name)) ? [path] : [];
  }));

  return files.flat();
}

const englishKeys = flattenKeys(en);
const norwegianKeys = flattenKeys(nb);
const englishKeySet = new Set(englishKeys);
const norwegianKeySet = new Set(norwegianKeys);
const missingNorwegianKeys = englishKeys.filter((key) => !norwegianKeySet.has(key));
const missingEnglishKeys = norwegianKeys.filter((key) => !englishKeySet.has(key));
const unresolvedStaticKeys = [];
const sourceFiles = await getSourceFiles('src');
const staticTranslationPattern = /\bt\(\s*['"]([^'"]+)['"]/g;

for (const file of sourceFiles) {
  const source = await readFile(file, 'utf8');

  for (const match of source.matchAll(staticTranslationPattern)) {
    if (readKey(en, match[1]) === undefined) {
      unresolvedStaticKeys.push(`${relative(process.cwd(), file)}: ${match[1]}`);
    }
  }
}

if (missingNorwegianKeys.length || missingEnglishKeys.length || unresolvedStaticKeys.length) {
  if (missingNorwegianKeys.length) {
    console.error('Missing Norwegian keys:', missingNorwegianKeys);
  }
  if (missingEnglishKeys.length) {
    console.error('Missing English keys:', missingEnglishKeys);
  }
  if (unresolvedStaticKeys.length) {
    console.error('Unresolved static t() keys:', unresolvedStaticKeys);
  }
  process.exit(1);
}

console.log(`Localization verified: ${englishKeys.length} matching keys and all static t() calls resolve.`);
