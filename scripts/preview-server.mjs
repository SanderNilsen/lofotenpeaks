import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

const address = `127.0.0.1:${process.env.PORT || '4173'}`;
const child = spawn(process.env.PHP_BIN || 'php', [
  '-S', address, '-t', resolve('dist'), resolve('scripts/php-router.php'),
], { stdio: 'inherit' });
child.on('error', () => {
  console.error('Server preview requires PHP 8.1+ with cURL. Set PHP_BIN to your PHP executable.');
  process.exitCode = 1;
});
child.on('exit', (code) => { process.exitCode = code ?? 1; });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
