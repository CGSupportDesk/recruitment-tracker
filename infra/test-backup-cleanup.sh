#!/usr/bin/env bash
set -Eeuo pipefail

# Non-destructive regression for backup failure cleanup. A mocked pg_dump fails
# before any database is touched; the backup helper must remove only its new
# partial timestamp directory.

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
TEMP_ROOT="$(mktemp -d)"
trap 'rm -rf -- "$TEMP_ROOT"' EXIT

BACKUP_ROOT="$TEMP_ROOT/backups"
RESUME_ROOT="$TEMP_ROOT/resumes"
MOCK_BIN="$TEMP_ROOT/bin"
mkdir -p -- "$BACKUP_ROOT" "$RESUME_ROOT" "$MOCK_BIN"
printf 'resume-test\n' > "$RESUME_ROOT/resume.txt"
printf '%s\n' '#!/usr/bin/env bash' 'exit 17' > "$MOCK_BIN/pg_dump"
chmod +x "$MOCK_BIN/pg_dump"

set +e
OUTPUT="$(PATH="$MOCK_BIN:$PATH" DATABASE_URL='postgresql://staging-db/truhyre' RESUME_STORAGE_ROOT="$RESUME_ROOT" BACKUP_ROOT="$BACKUP_ROOT" RETENTION_DAYS=30 bash "$SCRIPT_DIR/backup-oracle.sh" 2>&1)"
STATUS=$?
set -e

[[ "$STATUS" -ne 0 ]] || { printf 'Expected mocked pg_dump failure.\n' >&2; exit 1; }
if [[ -n "$(find "$BACKUP_ROOT" -mindepth 1 -maxdepth 1 -print -quit)" ]]; then
  printf 'Backup failure left a partial timestamp directory behind:\n%s\n' "$OUTPUT" >&2
  exit 1
fi

printf 'Backup failure cleanup test passed.\n'
