#!/usr/bin/env bash
set -euo pipefail

BACKUP_ROOT="${BACKUP_ROOT:-/srv/truhyre/backups}"
MAX_AGE_HOURS="${MAX_AGE_HOURS:-36}"
SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"

if [[ "${BACKUP_ROOT}" != /* || "${BACKUP_ROOT}" == "/" || "${BACKUP_ROOT}" == "/var" || "${BACKUP_ROOT}" == "/home" || "${BACKUP_ROOT}" == "/root" ]]; then
  printf 'BACKUP_ROOT must be a dedicated absolute backup directory.\n' >&2
  exit 2
fi
if [[ ! "${MAX_AGE_HOURS}" =~ ^[1-9][0-9]*$ ]]; then
  printf 'MAX_AGE_HOURS must be a positive integer.\n' >&2
  exit 2
fi
if ! command -v systemctl >/dev/null 2>&1; then
  printf 'systemctl is required to verify the backup timer.\n' >&2
  exit 2
fi
if ! systemctl is-enabled --quiet truhyre-backup.timer; then
  printf 'Backup timer is not enabled: truhyre-backup.timer\n' >&2
  exit 1
fi
if ! systemctl is-active --quiet truhyre-backup.timer; then
  printf 'Backup timer is not active: truhyre-backup.timer\n' >&2
  exit 1
fi

LATEST="$(BACKUP_ROOT="${BACKUP_ROOT}" bash "${SCRIPT_DIR}/find-verified-backup-oracle.sh")"
if [[ -z "${LATEST}" || ! -d "${LATEST}" ]]; then
  printf 'No verified backup was selected under %s\n' "${BACKUP_ROOT}" >&2
  exit 1
fi

NOW_EPOCH="$(date -u +%s)"
BACKUP_EPOCH="$(stat -c %Y -- "${LATEST}")"
AGE_SECONDS=$((NOW_EPOCH - BACKUP_EPOCH))
if (( AGE_SECONDS < 0 )); then
  printf 'Selected backup has a future timestamp: %s\n' "${LATEST}" >&2
  exit 1
fi
MAX_AGE_SECONDS=$((MAX_AGE_HOURS * 3600))
if (( AGE_SECONDS > MAX_AGE_SECONDS )); then
  printf 'Latest verified backup is stale: %s (age %ss, limit %sh)\n' "${LATEST}" "${AGE_SECONDS}" "${MAX_AGE_HOURS}" >&2
  exit 1
fi

printf 'Backup freshness passed: %s (age %ss, limit %sh)\n' "${LATEST}" "${AGE_SECONDS}" "${MAX_AGE_HOURS}"
