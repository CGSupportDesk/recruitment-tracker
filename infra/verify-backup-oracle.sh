#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${1:?Usage: verify-backup-oracle.sh /path/to/backup-timestamp}"

PYTHON_RUNNER="${PYTHON_RUNNER:-python3}"
if ! command -v "${PYTHON_RUNNER}" >/dev/null 2>&1 || ! "${PYTHON_RUNNER}" -c 'import sys' >/dev/null 2>&1; then
  PYTHON_RUNNER='python'
fi
if ! command -v "${PYTHON_RUNNER}" >/dev/null 2>&1 || ! "${PYTHON_RUNNER}" -c 'import sys' >/dev/null 2>&1; then
  printf 'A working Python interpreter is required for backup verification.\n' >&2
  exit 1
fi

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
SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
if ! "${PYTHON_RUNNER}" "${SCRIPT_DIR}/verify_resume_archive.py" "${BACKUP_DIR}/resumes.tar.gz"
then
  printf 'Resume archive contains an unsafe path, link, or special filesystem member.\n' >&2
  exit 1
fi

printf 'Backup verification passed: %s\n' "${BACKUP_DIR}"
