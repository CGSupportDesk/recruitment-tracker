import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

const root = join(process.cwd(), 'src');
const sourceFiles = [];

async function collect(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await collect(path);
    else if (/\.(css|ts|tsx)$/.test(entry.name)) sourceFiles.push(path);
  }
}

await collect(root);

const violations = [];
const forbiddenEmoji = /[\u{1F300}-\u{1FAFF}]/u;
const forbiddenLegacyGradient = /(?:from|via|to)-(?:amber|emerald|sky|violet|teal|rose|fuchsia|pink|cyan|indigo|orange)-\d/;
const forbiddenGradientToken = /(?:from|via|to)-(?!brand-|white(?:\/|\b)|slate-|transparent(?:\/|\b))[a-z]+-\d/;
const forbiddenLegacyAccent = /(?:bg|text|border|ring)-(?:amber|emerald|sky|violet|teal|rose|fuchsia|pink|cyan|indigo|orange)-\d/;
const forbiddenIconLibrary = /from ['"](?:react-icons|@fortawesome|@heroicons|@radix-ui\/react-icons|phosphor-react|react-feather)['"]/;
const forbiddenStandaloneFonts = /(?:DM Sans|DM Mono|Fraunces)/;
const forbiddenBriefcaseColors = /#(?:0f6e56|1d9e75|378add)/i;
const forbiddenUnbrandedChartColors = /#(?:f59e0b|059669|3b82f6|8b5cf6|ec4899|06b6d4)/i;
const briefcaseSection = /\/\* HR Briefcase:[\s\S]*$/;
const rawHexColor = /#[0-9a-fA-F]{3,8}/;

for (const path of sourceFiles) {
  const source = await readFile(path, 'utf8');
  const relativePath = relative(process.cwd(), path).replaceAll('\\', '/');
  if (forbiddenEmoji.test(source)) violations.push(`${relativePath}: emoji icon/source text found`);
  if (forbiddenLegacyGradient.test(source)) {
    violations.push(`${relativePath}: non-brand decorative gradient token found`);
  }
  if (forbiddenGradientToken.test(source)) {
    violations.push(`${relativePath}: gradient must use brand, white, slate, or transparent tokens`);
  }
  if (forbiddenLegacyAccent.test(source)) {
    violations.push(`${relativePath}: accent utility must use truhyre brand or neutral tokens`);
  }
  if (forbiddenIconLibrary.test(source)) {
    violations.push(`${relativePath}: use Lucide icons for the shared truhyre icon language`);
  }
  if (forbiddenStandaloneFonts.test(source)) {
    violations.push(`${relativePath}: use the shared truhyre font stack instead of standalone module fonts`);
  }
  if (forbiddenBriefcaseColors.test(source)) violations.push(`${relativePath}: retired Briefcase teal/blue color found`);
  if (forbiddenUnbrandedChartColors.test(source)) violations.push(`${relativePath}: unbranded chart/accent color found`);
  if (rawHexColor.test(source) && relativePath !== 'src/index.css' && relativePath !== 'src/lib/theme.ts') {
    violations.push(`${relativePath}: raw hex colors must be defined in the shared palette/token files`);
  }
  if (relativePath === 'src/index.css') {
    const briefcaseSource = source.match(briefcaseSection)?.[0] ?? '';
    if (rawHexColor.test(briefcaseSource)) violations.push(`${relativePath}: Briefcase styles must use shared truhyre color tokens instead of raw hex colors`);
  }
}

if (violations.length) {
  console.error(violations.join('\n'));
  process.exit(1);
}

console.log(`Brand consistency passed across ${sourceFiles.length} source files.`);
