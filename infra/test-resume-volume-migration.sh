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

printf 'Resume volume migration refusal test passed.\n'
