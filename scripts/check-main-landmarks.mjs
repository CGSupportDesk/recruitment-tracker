import { readFileSync } from 'node:fs';

const files = [
  'src/App.tsx',
  'src/components/AppShell.tsx',
  'src/pages/CareersPage.tsx',
  'src/pages/LoginPage.tsx',
  'src/pages/SetupRequired.tsx',
];

const failures = [];
let landmarkCount = 0;

for (const file of files) {
  const source = readFileSync(file, 'utf8');
  const tags = source.match(/<main\b[^>]*>/g) || [];
  landmarkCount += tags.length;
  tags.forEach((tag, index) => {
    if (!/\baria-(?:label|labelledby)=/.test(tag)) {
      failures.push(`${file} main landmark ${index + 1} has no accessible name`);
    }
  });
}

if (!landmarkCount || failures.length) {
  console.error(failures.length ? failures.join('\n') : 'No main landmarks were found in the application shell sources.');
  process.exit(1);
}

console.log(`Main landmark check passed: ${landmarkCount} named landmarks across ${files.length} shell/page sources.`);
