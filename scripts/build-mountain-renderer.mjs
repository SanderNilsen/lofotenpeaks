import { cp, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { loadEnv } from 'vite';
import { nb } from '../src/i18n/nb.js';
import { en } from '../src/i18n/en.js';

const env = loadEnv('production', process.cwd(), 'VITE_');
const output = resolve('dist/_server');
await mkdir(output, { recursive: true });
await cp(resolve('server'), output, { recursive: true });
// Only the same public credentials already used by the browser. Never a service-role key.
await writeFile(resolve(output, 'config.json'), JSON.stringify({
  supabaseUrl: env.VITE_SUPABASE_URL || '',
  anonKey: env.VITE_SUPABASE_ANON_KEY || '',
}));
await writeFile(resolve(output, 'dictionaries.json'), JSON.stringify({ nb, en }));
console.log('Mountain renderer: packaged request-time PHP rendering and dictionaries.');
await cp('src/features/mountains/collections.json', resolve(output, 'collections.json'));
