#!/usr/bin/env bash
set -Eeuo pipefail

# Non-destructive safety regression for the resume-volume migration helper.
# This intentionally uses ordinary directories, not a mounted filesystem, and
# proves the helper refuses to reach the copy phase without a mounted target.

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
TEMP_ROOT="$(mktemp -d)"
trap 'rm -rf -- "$TEMP_ROOT"' EXIT

mkdir -p -- "$TEMP_ROOT/source" "$TEMP_ROOT/target"
printf 'resume-test\n' > "$TEMP_ROOT/source/resume.txt"

set +e
OUTPUT="$(SOURCE_RESUME_ROOT="$TEMP_ROOT/source" TARGET_RESUME_ROOT="$TEMP_ROOT/target" TARGET_MOUNTPOINT="$TEMP_ROOT/target" bash "$SCRIPT_DIR/migrate-resume-volume-oracle.sh" 2>&1)"
STATUS=$?
set -e

[[ "$STATUS" -ne 0 ]] || { printf 'Expected an unmounted target to be rejected.\n' >&2; exit 1; }
grep -Fq 'target mountpoint is not mounted' <<<"$OUTPUT" || {
  printf 'Unexpected refusal output:\n%s\n' "$OUTPUT" >&2
  exit 1
}

FAKE_BIN="$TEMP_ROOT/bin"
mkdir -p -- "$FAKE_BIN"
printf '%s\n' '#!/usr/bin/env bash' 'exit 0' > "$FAKE_BIN/mountpoint"
printf '%s\n' '#!/usr/bin/env bash' 'printf "Avail\n0\n"' > "$FAKE_BIN/df"
printf '%s\n' '#!/usr/bin/env bash' "printf 'rsync-called\n' > '$TEMP_ROOT/rsync-called'" > "$FAKE_BIN/rsync"
chmod +x "$FAKE_BIN/mountpoint" "$FAKE_BIN/df" "$FAKE_BIN/rsync"

set +e
OUTPUT="$(PATH="$FAKE_BIN:$PATH" SOURCE_RESUME_ROOT="$TEMP_ROOT/source" TARGET_RESUME_ROOT="$TEMP_ROOT/target" TARGET_MOUNTPOINT="$TEMP_ROOT/target" MIGRATION_CONFIRM=APPROVED_RESUME_VOLUME_MIGRATION APPLY_RESUME_MIGRATION=1 bash "$SCRIPT_DIR/migrate-resume-volume-oracle.sh" 2>&1)"
STATUS=$?
set -e

[[ "$STATUS" -ne 0 ]] || { printf 'Expected insufficient target capacity to be rejected.\n' >&2; exit 1; }
grep -Fq 'target volume does not have enough free space' <<<"$OUTPUT" || {
  printf 'Unexpected capacity refusal output:\n%s\n' "$OUTPUT" >&2
  exit 1
}
[[ ! -e "$TEMP_ROOT/rsync-called" ]] || {
  printf 'The migration invoked rsync despite insufficient capacity.\n' >&2
  exit 1
}

printf 'Resume volume migration refusal and capacity-guard tests passed.\n'
