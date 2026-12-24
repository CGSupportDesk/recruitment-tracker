import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';

const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' })
  .split('\0')
  .filter(Boolean);
const violations = [];
const secretPatterns = [
  /(?:^|[^A-Za-z0-9])gsk_[A-Za-z0-9]{20,}/,
  /(?:^|[^A-Za-z0-9])vcp_[A-Za-z0-9]{20,}/,
  /(?:^|[^A-Za-z0-9])(?:ghp|github_pat)_[A-Za-z0-9_]{20,}/,
  /(?:^|[^A-Za-z0-9])AKIA[0-9A-Z]{16}/,
  /(?:^|[^A-Za-z0-9])sk_live_[A-Za-z0-9]{16,}/,
];

for (const file of files) {
  const normalized = file.replaceAll('\\', '/');
  if (/(^|\/)\.env(?:\.|$)/.test(normalized) && !/(^|\/)\.env\.example$/.test(normalized)) {
    violations.push(`${file}: production environment file is tracked`);
    continue;
  }
  if (/\.(?:pem|key)$/.test(normalized)) {
    violations.push(`${file}: private-key file is tracked`);
    continue;
  }
  const source = await readFile(file, 'utf8').catch(() => '');
  if (secretPatterns.some((pattern) => pattern.test(source))) violations.push(`${file}: credential-shaped token found`);
}

if (violations.length) {
  console.error(violations.join('\n'));
  process.exit(1);
}

console.log(`Tracked-secret scan passed across ${files.length} tracked files.`);
