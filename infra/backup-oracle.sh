#!/usr/bin/env bash
set -euo pipefail

: "${DATABASE_URL:?Set DATABASE_URL to the private Oracle PostgreSQL connection string}"
: "${RESUME_STORAGE_ROOT:?Set RESUME_STORAGE_ROOT to the private resume volume}"

BACKUP_ROOT="${BACKUP_ROOT:-/srv/truhyre/backups}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"
# The API uses SQLAlchemy's asyncpg scheme; pg_dump uses libpq's standard
# PostgreSQL scheme. Normalize only the driver prefix and preserve credentials,
# host, port and query parameters exactly as configured.
PG_DUMP_DATABASE_URL="$(printf '%s' "${DATABASE_URL}" | sed 's#^postgresql+asyncpg://#postgresql://#')"

if [[ ! -d "${RESUME_STORAGE_ROOT}" ]]; then
  printf 'RESUME_STORAGE_ROOT must point to an existing resume directory.\n' >&2
  exit 1
fi
if [[ "${BACKUP_ROOT}" != /* ]]; then
  printf 'BACKUP_ROOT must be a dedicated absolute backup directory, not a broad system path.\n' >&2
  exit 1
fi
BACKUP_ROOT="$(realpath -m -- "${BACKUP_ROOT}")"
case "${BACKUP_ROOT}" in
  /|/var|/home|/root)
    printf 'BACKUP_ROOT must be a dedicated absolute backup directory, not a broad system path.\n' >&2
    exit 1
    ;;
esac
if [[ ! "${RETENTION_DAYS}" =~ ^[0-9]+$ || "${RETENTION_DAYS}" -lt 1 ]]; then
  printf 'RETENTION_DAYS must be a positive integer.\n' >&2
  exit 1
fi

STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
DESTINATION="${BACKUP_ROOT}/${STAMP}"

if [[ -e "${DESTINATION}" ]]; then
  printf 'Backup destination already exists; refusing to overwrite: %s\n' "${DESTINATION}" >&2
  exit 1
fi
mkdir -p "${DESTINATION}"
chmod 700 "${DESTINATION}"

# A failed pg_dump, archive or verification must not leave a directory that
# looks like the newest backup to operators or recovery automation. The target
# is derived from the already-validated dedicated backup root and this run's
# UTC stamp; remove only this newly-created partial directory on failure.
cleanup_partial_backup() {
  status=$?
  if [[ "${status}" -ne 0 && -n "${DESTINATION:-}" && "${DESTINATION}" == "${BACKUP_ROOT}/"* && -d "${DESTINATION}" ]]; then
    rm -rf -- "${DESTINATION}"
  fi
  exit "${status}"
}
trap cleanup_partial_backup EXIT

pg_dump "${PG_DUMP_DATABASE_URL}" --format=custom --no-owner --no-acl --file="${DESTINATION}/database.dump"
tar --create --gzip --file="${DESTINATION}/resumes.tar.gz" --directory="${RESUME_STORAGE_ROOT}" .

(cd "${DESTINATION}" && sha256sum database.dump resumes.tar.gz > SHA256SUMS)

# Do not report a successful backup until the artifacts can be read and the
# resume archive passes the same path/link safety checks used before restore.
bash "$(dirname "${BASH_SOURCE[0]}")/verify-backup-oracle.sh" "${DESTINATION}"
trap - EXIT

find "${BACKUP_ROOT}" -mindepth 1 -maxdepth 1 -type d -mtime "+${RETENTION_DAYS}" -exec rm -rf -- {} +
printf 'Created backup %s\n' "${DESTINATION}"
