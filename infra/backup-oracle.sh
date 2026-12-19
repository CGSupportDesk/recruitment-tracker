#!/usr/bin/env bash
set -euo pipefail

: "${DATABASE_URL:?Set DATABASE_URL to the private Oracle PostgreSQL connection string}"
: "${RESUME_STORAGE_ROOT:?Set RESUME_STORAGE_ROOT to the private resume volume}"

BACKUP_ROOT="${BACKUP_ROOT:-/srv/truhyre/backups}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
DESTINATION="${BACKUP_ROOT}/${STAMP}"

mkdir -p "${DESTINATION}"
chmod 700 "${DESTINATION}"

pg_dump "${DATABASE_URL}" --format=custom --no-owner --no-acl --file="${DESTINATION}/database.dump"
tar --create --gzip --file="${DESTINATION}/resumes.tar.gz" --directory="${RESUME_STORAGE_ROOT}" .

(cd "${DESTINATION}" && sha256sum database.dump resumes.tar.gz > SHA256SUMS)

find "${BACKUP_ROOT}" -mindepth 1 -maxdepth 1 -type d -mtime "+${RETENTION_DAYS}" -exec rm -rf -- {} +
printf 'Created backup %s\n' "${DESTINATION}"
