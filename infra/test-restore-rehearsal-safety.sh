#!/usr/bin/env bash
set -Eeuo pipefail

# Non-destructive safety regression for the staging-only restore rehearsal.
# Each case must be rejected before the backup verifier or any restore command
# can run.

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"

run_refusal() {
  local expected_message="$1"
  shift
  set +e
  local output
  output="$("$@" 2>&1)"
  local status=$?
  set -e
  [[ "$status" -ne 0 ]] || { printf 'Expected restore rehearsal refusal.\n' >&2; exit 1; }
  grep -Fq "$expected_message" <<<"$output" || {
    printf 'Unexpected restore rehearsal output:\n%s\n' "$output" >&2
    exit 1
  }
}

run_refusal 'RESTORE_CONFIRM must be STAGING_ONLY' \
  env RESTORE_DATABASE_URL='postgresql://staging-db/truhyre' \
    RESTORE_STORAGE_ROOT='/restore/resumes' \
    RESTORE_CONFIRM='NOT_APPROVED' \
    bash "$SCRIPT_DIR/restore-rehearsal-oracle.sh" /restore/backup

run_refusal 'database target looks production-like' \
  env RESTORE_DATABASE_URL='postgresql://staging-db@production.example/truhyre' \
    RESTORE_STORAGE_ROOT='/restore/resumes' \
    RESTORE_CONFIRM='STAGING_ONLY' \
    bash "$SCRIPT_DIR/restore-rehearsal-oracle.sh" /restore/backup

run_refusal 'storage target must be under /restore or /srv/truhyre/restore' \
  env RESTORE_DATABASE_URL='postgresql://staging-db/truhyre' \
    RESTORE_STORAGE_ROOT='/tmp/truhyre-restore' \
    RESTORE_CONFIRM='STAGING_ONLY' \
    bash "$SCRIPT_DIR/restore-rehearsal-oracle.sh" /restore/backup

printf 'Restore rehearsal safety tests passed.\n'
