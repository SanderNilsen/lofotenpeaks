import { spawnSync } from 'node:child_process';

// Optional XML export from the same runtime reader used by /sitemap.xml.
// Build first; the deployed sitemap is generated on request and needs no export.
const result = spawnSync(process.env.PHP_BIN || 'php', ['-r',
  'require "dist/_server/render.php"; echo renderSitemap(readServerJson("config"));',
], { stdio: 'inherit' });
if (result.error) console.error('Sitemap export requires PHP 8.1+ with cURL and an existing build. Set PHP_BIN if needed.');
process.exitCode = result.status ?? 1;
