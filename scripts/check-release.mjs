import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const fullPythonAudit = process.env.TRUHYRE_FULL_PY_AUDIT === '1';
const gitBashPath = process.platform === 'win32'
  ? join(process.env.ProgramFiles || 'C:\\Program Files', 'Git', 'bin', 'bash.exe')
  : null;
const bashCommand = gitBashPath && existsSync(gitBashPath) ? `"${gitBashPath}"` : 'bash';
const pythonAuditCommand = fullPythonAudit
  ? 'python -m pip_audit -r backend/requirements-dev.txt --progress-spinner off --timeout 30'
  : 'python -m pip_audit -r backend/requirements-dev.txt --no-deps --disable-pip --progress-spinner off --timeout 30';

const steps = [
  ['Brand consistency', 'npm run check:brand'],
  ['Named landmarks', 'npm run check:landmarks'],
  ['Project artifacts', 'npm run check:docs'],
  ['Tracked secrets', 'npm run check:secrets'],
  ['Legacy API guard coverage', 'npm run check:legacy-api'],
  ['Legacy handler build dependency', 'npm run check:legacy-build'],
  ['Legacy presence heartbeat invariant', 'npm run check:legacy-presence'],
  ['Frontend regression', 'npm test'],
  ['ESLint', 'npm run lint'],
  ['Production build', 'npm run build'],
  ['Legacy API TypeScript contract', 'npm run check:api'],
  ['Initial bundle budget', 'npm run check:bundle'],
  ['Python compilation', 'python -m compileall -q backend/app backend/scripts'],
  [fullPythonAudit ? 'Python dependency audit (full resolver)' : 'Python dependency audit (pinned requirements)', pythonAuditCommand],
  ['Backend regression', 'python -m pytest backend/tests -q'],
  ['Backup cleanup safety', `${bashCommand} infra/test-backup-cleanup.sh`],
  ['Resume volume safety', `${bashCommand} infra/test-resume-volume-migration.sh`],
  ['Restore rehearsal safety', `${bashCommand} infra/test-restore-rehearsal-safety.sh`],
  ['OCI uploader safety', `${bashCommand} infra/test-upload-backup-oci.sh`],
];

const startedAt = Date.now();
for (const [label, command] of steps) {
  console.log(`\n[release-gate] ${label}`);
  const result = spawnSync(command, { cwd: process.cwd(), encoding: 'utf8', shell: true, stdio: 'inherit' });
  if (result.error) {
    console.error(`[release-gate] ${label} could not start: ${result.error.message}`);
    process.exit(1);
  }
  if (result.status !== 0) {
    console.error(`[release-gate] ${label} failed with exit code ${result.status ?? 'unknown'}.`);
    process.exit(result.status || 1);
  }
}

console.log(`\n[release-gate] passed ${steps.length} checks in ${((Date.now() - startedAt) / 1000).toFixed(1)}s.`);
