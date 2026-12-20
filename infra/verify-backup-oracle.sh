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
if ! python3 - "${BACKUP_DIR}/resumes.tar.gz" <<'PY'
import sys
import tarfile
from pathlib import PurePosixPath

archive_path = sys.argv[1]
with tarfile.open(archive_path, mode='r:gz') as archive:
    for member in archive.getmembers():
        parts = PurePosixPath(member.name).parts
        if member.name.startswith('/') or '..' in parts or member.issym() or member.islnk():
            print(f'Unsafe archive member: {member.name}', file=sys.stderr)
            raise SystemExit(1)
PY
then
  printf 'Resume archive contains an absolute, parent-directory, or link member.\n' >&2
  exit 1
fi

printf 'Backup verification passed: %s\n' "${BACKUP_DIR}"
