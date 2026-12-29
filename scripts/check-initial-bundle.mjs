import { readFile, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';

const distAssets = join(process.cwd(), 'dist', 'assets');
const budgetBytes = 100 * 1024;
const files = (await readdir(distAssets)).filter((name) => /^index-[^/]+\.js$/.test(name));

if (files.length !== 1) {
  throw new Error(`Expected exactly one initial index JavaScript bundle, found ${files.length}. Run npm run build first.`);
}

const file = files[0];
const size = (await stat(join(distAssets, file))).size;
console.log(`Initial bundle: ${file} (${size} bytes; budget ${budgetBytes} bytes)`);

if (size > budgetBytes) {
  throw new Error(`Initial bundle exceeds the ${budgetBytes}-byte budget.`);
}

const indexHtml = await readFile(join(process.cwd(), 'dist', 'index.html'), 'utf8');
const routeOnlyPreloads = [...indexHtml.matchAll(/modulepreload[^>]+href="([^"]+)"/g)]
  .map((match) => match[1])
  .filter((href) => /(?:pdf|documents|charts?)[-_]/i.test(href));
if (routeOnlyPreloads.length) {
  throw new Error(`Route-only dependencies were preloaded on the entry path: ${routeOnlyPreloads.join(', ')}`);
}
console.log('Entry path excludes PDF, document-conversion and chart route chunks.');
