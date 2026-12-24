#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${1:?Usage: RESTORE_CONFIRM=STAGING_ONLY RESTORE_DATABASE_URL=... RESTORE_STORAGE_ROOT=/restore/resumes restore-rehearsal-oracle.sh /path/to/backup-timestamp}"
: "${RESTORE_DATABASE_URL:?Set RESTORE_DATABASE_URL to a disposable staging PostgreSQL database}"
: "${RESTORE_STORAGE_ROOT:?Set RESTORE_STORAGE_ROOT to a disposable staging resume directory}"
: "${RESTORE_CONFIRM:?Set RESTORE_CONFIRM=STAGING_ONLY; this script refuses production-style targets}"

if [[ "${RESTORE_CONFIRM}" != "STAGING_ONLY" ]]; then
  printf 'Restore rehearsal refused: RESTORE_CONFIRM must be STAGING_ONLY.\n' >&2
  exit 1
fi

case "${RESTORE_DATABASE_URL,,}" in
  *prod*|*production*|*theclosinggap.net*)
    printf 'Restore rehearsal refused: database target looks production-like.\n' >&2
    exit 1
    ;;
esac

RESTORE_STORAGE_ROOT="$(realpath -m -- "${RESTORE_STORAGE_ROOT}")"
case "${RESTORE_STORAGE_ROOT}" in
  /restore/*|/srv/truhyre/restore/*) ;;
  *)
    printf 'Restore rehearsal refused: storage target must be under /restore or /srv/truhyre/restore.\n' >&2
    exit 1
    ;;
esac

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
bash "${SCRIPT_DIR}/verify-backup-oracle.sh" "${BACKUP_DIR}"

pg_restore --clean --if-exists --no-owner --no-acl --dbname="${RESTORE_DATABASE_URL}" "${BACKUP_DIR}/database.dump"
mkdir -p "${RESTORE_STORAGE_ROOT}"
find "${RESTORE_STORAGE_ROOT}" -mindepth 1 -maxdepth 1 -exec rm -rf -- {} +
tar --extract --gzip --file="${BACKUP_DIR}/resumes.tar.gz" --directory="${RESTORE_STORAGE_ROOT}"

printf 'Staging restore rehearsal passed: %s\n' "${BACKUP_DIR}"
