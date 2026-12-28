#!/usr/bin/env bash
set -Eeuo pipefail

# Safe-by-default migration helper for moving private resumes from the Oracle
# boot-disk path to a dedicated mounted block volume. It performs only a
# preflight unless APPLY_RESUME_MIGRATION=1 and the explicit confirmation are
# both supplied. It never deletes the source tree.

SOURCE_RESUME_ROOT="${SOURCE_RESUME_ROOT:-/var/lib/truhyre/resumes}"
TARGET_RESUME_ROOT="${TARGET_RESUME_ROOT:?Set TARGET_RESUME_ROOT to the mounted private resume volume path}"
TARGET_MOUNTPOINT="${TARGET_MOUNTPOINT:-${TARGET_RESUME_ROOT}}"
MIGRATION_CONFIRM="${MIGRATION_CONFIRM:-}"
APPLY_RESUME_MIGRATION="${APPLY_RESUME_MIGRATION:-0}"

fail() {
  printf 'Resume volume migration refused: %s\n' "$1" >&2
  exit 1
}

case "$SOURCE_RESUME_ROOT" in
  /*) ;;
  *) fail 'SOURCE_RESUME_ROOT must be an absolute path.' ;;
esac
case "$TARGET_RESUME_ROOT" in
  /*) ;;
  *) fail 'TARGET_RESUME_ROOT must be an absolute path.' ;;
esac
case "$TARGET_MOUNTPOINT" in
  /*) ;;
  *) fail 'TARGET_MOUNTPOINT must be an absolute path.' ;;
esac

SOURCE_RESUME_ROOT="$(realpath -e -- "$SOURCE_RESUME_ROOT")"
TARGET_MOUNTPOINT="$(realpath -e -- "$TARGET_MOUNTPOINT")"
TARGET_RESUME_ROOT="$(realpath -m -- "$TARGET_RESUME_ROOT")"

[[ -d "$SOURCE_RESUME_ROOT" ]] || fail "source directory does not exist: $SOURCE_RESUME_ROOT"
[[ "$SOURCE_RESUME_ROOT" != "/" && "$SOURCE_RESUME_ROOT" != "/var" && "$SOURCE_RESUME_ROOT" != "/var/lib" ]] || fail 'source path is too broad.'
[[ "$TARGET_RESUME_ROOT" != "/" && "$TARGET_RESUME_ROOT" != "/var" && "$TARGET_RESUME_ROOT" != "/var/lib" ]] || fail 'target path is too broad.'
[[ "$SOURCE_RESUME_ROOT" != "$TARGET_RESUME_ROOT" ]] || fail 'source and target must be different.'
case "$TARGET_RESUME_ROOT" in
  "$TARGET_MOUNTPOINT"|"$TARGET_MOUNTPOINT"/*) ;;
  *) fail 'target path must be inside the mounted target volume.' ;;
esac
mountpoint -q -- "$TARGET_MOUNTPOINT" || fail "target mountpoint is not mounted: $TARGET_MOUNTPOINT"
mkdir -p -- "$TARGET_RESUME_ROOT"
[[ -z "$(find "$SOURCE_RESUME_ROOT" -type l -print -quit)" ]] || fail 'source tree contains symlinks; replace them with regular files before migration.'
[[ -z "$(find "$TARGET_RESUME_ROOT" -type l -print -quit)" ]] || fail 'target tree contains symlinks; clean the target before migration.'

source_files="$(find "$SOURCE_RESUME_ROOT" -type f -printf '.' | wc -c)"
source_bytes="$(find "$SOURCE_RESUME_ROOT" -type f -printf '%s\n' | awk '{total += $1} END {print total + 0}')"
target_files="$(find "$TARGET_RESUME_ROOT" -type f -printf '.' | wc -c)"
target_bytes="$(find "$TARGET_RESUME_ROOT" -type f -printf '%s\n' | awk '{total += $1} END {print total + 0}')"

printf 'Source: %s (%s files, %s bytes)\n' "$SOURCE_RESUME_ROOT" "$source_files" "$source_bytes"
printf 'Target: %s (%s files, %s bytes)\n' "$TARGET_RESUME_ROOT" "$target_files" "$target_bytes"
if [[ "$APPLY_RESUME_MIGRATION" != '1' ]]; then
  printf 'Preflight passed. Re-run with MIGRATION_CONFIRM=APPROVED_RESUME_VOLUME_MIGRATION APPLY_RESUME_MIGRATION=1 to copy files.\n'
  exit 0
fi

[[ "$MIGRATION_CONFIRM" == 'APPROVED_RESUME_VOLUME_MIGRATION' ]] || fail 'set MIGRATION_CONFIRM=APPROVED_RESUME_VOLUME_MIGRATION for the copy step.'
command -v rsync >/dev/null 2>&1 || fail 'rsync is required for the copy step.'

rsync -aHAX --numeric-ids --human-readable --info=stats2 "$SOURCE_RESUME_ROOT/" "$TARGET_RESUME_ROOT/"

target_files_after="$(find "$TARGET_RESUME_ROOT" -type f -printf '.' | wc -c)"
target_bytes_after="$(find "$TARGET_RESUME_ROOT" -type f -printf '%s\n' | awk '{total += $1} END {print total + 0}')"
[[ "$target_files_after" == "$source_files" ]] || fail "file-count verification failed: source=$source_files target=$target_files_after"
[[ "$target_bytes_after" == "$source_bytes" ]] || fail "byte-count verification failed: source=$source_bytes target=$target_bytes_after"
printf 'Resume volume migration copy and count/byte verification passed. Source was retained.\n'
