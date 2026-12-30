import { readFile } from 'node:fs/promises';

const packageJson = JSON.parse(await readFile('package.json', 'utf8'));
const legacySource = await readFile('server/_shared.ts', 'utf8');
const dependencyName = '@neondatabase/serverless';
const declared = packageJson.dependencies?.[dependencyName] || packageJson.devDependencies?.[dependencyName];
const failures = [];

if (legacySource.includes(dependencyName) && !declared) {
  failures.push(`${dependencyName} is imported by the retired Vercel handler build but is not declared in package.json`);
}

if (failures.length) {
  console.error(`Legacy build dependency check failed:\n- ${failures.join('\n- ')}`);
  process.exit(1);
}

console.log(`Legacy build dependency check passed: ${dependencyName} remains declared for compile-time compatibility.`);
