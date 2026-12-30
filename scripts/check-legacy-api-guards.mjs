import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

const apiRoot = join(process.cwd(), 'api');

async function collectTypeScriptFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await collectTypeScriptFiles(path));
    else if (entry.isFile() && path.endsWith('.ts')) files.push(path);
  }
  return files;
}

const files = await collectTypeScriptFiles(apiRoot);
const failures = [];

for (const file of files) {
  const source = await readFile(file, 'utf8');
  if (!source.includes('export default')) continue;
  if (!source.includes('legacyApiDisabled')) failures.push(`${relative(process.cwd(), file)}: missing legacyApiDisabled import/use`);
  else if (!/legacyApiDisabled\(req,\s*res\)/.test(source)) failures.push(`${relative(process.cwd(), file)}: missing request guard call`);
}

if (failures.length) {
  console.error(`Legacy API guard check failed for ${failures.length} handler(s):`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}

console.log(`Legacy API guard check passed across ${files.length} TypeScript handler file(s).`);
