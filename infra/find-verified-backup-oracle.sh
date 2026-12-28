#!/usr/bin/env bash
set -euo pipefail

BACKUP_ROOT="${BACKUP_ROOT:-/srv/truhyre/backups}"
SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"

if [[ "${BACKUP_ROOT}" != /* ]]; then
  printf 'BACKUP_ROOT must be a dedicated absolute backup directory.\n' >&2
  exit 1
fi
BACKUP_ROOT="$(realpath -m -- "${BACKUP_ROOT}")"
case "${BACKUP_ROOT}" in
  /|/var|/home|/root)
    printf 'BACKUP_ROOT must be a dedicated absolute backup directory.\n' >&2
    exit 1
    ;;
esac
if [[ ! -d "${BACKUP_ROOT}" ]]; then
  printf 'Backup root does not exist: %s\n' "${BACKUP_ROOT}" >&2
  exit 1
fi

# Directory mtime is only a candidate ordering hint. Each candidate must pass
# the full checksum, pg_restore readability and archive-safety verifier.
while IFS= read -r candidate; do
  [[ -n "${candidate}" ]] || continue
  if [[ ! -f "${candidate}/database.dump" || ! -f "${candidate}/resumes.tar.gz" || ! -f "${candidate}/SHA256SUMS" ]]; then
    continue
  fi
  if bash "${SCRIPT_DIR}/verify-backup-oracle.sh" "${candidate}" >&2; then
    printf '%s\n' "${candidate}"
    exit 0
  fi
done < <(find "${BACKUP_ROOT}" -mindepth 1 -maxdepth 1 -type d -printf '%T@ %p\n' | sort -nr | sed 's/^[^ ]* //')

printf 'No verified backup found under %s.\n' "${BACKUP_ROOT}" >&2
exit 1
