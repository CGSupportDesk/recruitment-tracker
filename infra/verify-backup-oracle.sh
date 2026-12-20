#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${1:?Usage: verify-backup-oracle.sh /path/to/backup-timestamp}"

if [[ ! -d "${BACKUP_DIR}" ]]; then
  printf 'Backup directory does not exist: %s\n' "${BACKUP_DIR}" >&2
  exit 1
fi

for artifact in database.dump resumes.tar.gz SHA256SUMS; do
  if [[ ! -f "${BACKUP_DIR}/${artifact}" ]]; then
    printf 'Missing backup artifact: %s\n' "${BACKUP_DIR}/${artifact}" >&2
    exit 1
  fi
done

(cd "${BACKUP_DIR}" && sha256sum --check SHA256SUMS)
pg_restore --list "${BACKUP_DIR}/database.dump" >/dev/null
if ! tar --list --gzip --file="${BACKUP_DIR}/resumes.tar.gz" | awk '$0 ~ /^\// || $0 ~ /(^|\/)\.\.(\/|$)/ { print "Unsafe archive member: " $0 > "/dev/stderr"; bad = 1 } END { exit bad }'; then
  printf 'Resume archive contains an absolute or parent-directory path.\n' >&2
  exit 1
fi

printf 'Backup verification passed: %s\n' "${BACKUP_DIR}"
