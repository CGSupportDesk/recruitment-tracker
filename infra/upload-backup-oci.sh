#!/usr/bin/env bash
set -euo pipefail

# Upload one already-verified backup directory to a private OCI Object Storage
# bucket. This script never creates buckets, changes bucket policies, or
# deletes remote objects. It is deliberately confirmation-gated because the
# archive contains confidential candidate data.

BACKUP_DIR="${1:?Usage: upload-backup-oci.sh /path/to/verified-backup [--dry-run]}"
DRY_RUN="${2:-}"
SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"

: "${OCI_NAMESPACE:?Set OCI_NAMESPACE to the tenancy Object Storage namespace}"
: "${OCI_BUCKET:?Set OCI_BUCKET to an existing private backup bucket}"
OCI_PREFIX="${OCI_PREFIX:-truhyre-backups}"
OCI_AUTH="${OCI_AUTH:-api_key}"
OFFSITE_BACKUP_CONFIRM="${OFFSITE_BACKUP_CONFIRM:-}"

if [[ -z "${OCI_PREFIX}" || "${OCI_PREFIX}" == /* || "${OCI_PREFIX}" == *'..'* || "${OCI_PREFIX}" =~ [[:cntrl:]] ]]; then
  printf 'OCI_PREFIX must be a non-empty relative object prefix without traversal or control characters.\n' >&2
  exit 1
fi

if [[ ! -d "${BACKUP_DIR}" ]]; then
  printf 'Backup directory does not exist: %s\n' "${BACKUP_DIR}" >&2
  exit 1
fi

# Re-run the same artifact and archive safety checks used by the restore path.
bash "${SCRIPT_DIR}/verify-backup-oracle.sh" "${BACKUP_DIR}"

if ! command -v oci >/dev/null 2>&1; then
  printf 'OCI CLI is required for off-host upload. No data was uploaded.\n' >&2
  exit 1
fi

if [[ "${OCI_AUTH}" != "api_key" && "${OCI_AUTH}" != "instance_principal" ]]; then
  printf 'OCI_AUTH must be api_key or instance_principal.\n' >&2
  exit 1
fi

AUTH_ARGS=()
if [[ "${OCI_AUTH}" == "instance_principal" ]]; then
  AUTH_ARGS+=(--auth instance_principal)
fi

BUCKET_JSON="$(oci os bucket get \
  --namespace-name "${OCI_NAMESPACE}" \
  --bucket-name "${OCI_BUCKET}" \
  "${AUTH_ARGS[@]}" \
  --output json)"

if ! python3 - "${BUCKET_JSON}" <<'PY'
import json
import sys

bucket = json.loads(sys.argv[1]).get('data', {})
public_access = str(bucket.get('public-access-type', '')).lower().replace('-', '').replace('_', '')
if public_access not in {'nobody', 'nopublicaccess'}:
    raise SystemExit('Refusing upload: OCI bucket is not private (public-access-type must be NoPublicAccess).')
PY
then
  exit 1
fi

STAMP="$(basename "$(realpath -- "${BACKUP_DIR}")")"
REMOTE_PREFIX="${OCI_PREFIX%/}/${STAMP}"
ARTIFACTS=(database.dump resumes.tar.gz SHA256SUMS)

if [[ "${DRY_RUN}" == "--dry-run" ]]; then
  printf 'DRY RUN: verified private bucket %s/%s; would upload %s/%s (%s)\n' \
    "${OCI_NAMESPACE}" "${OCI_BUCKET}" "${REMOTE_PREFIX}" "${ARTIFACTS[*]}" "${BACKUP_DIR}"
  exit 0
fi

if [[ "${OFFSITE_BACKUP_CONFIRM}" != "APPROVED_OFFSITE_BACKUP" ]]; then
  printf 'Refusing upload: set OFFSITE_BACKUP_CONFIRM=APPROVED_OFFSITE_BACKUP for a real upload.\n' >&2
  exit 2
fi

for artifact in "${ARTIFACTS[@]}"; do
  oci os object put \
    --namespace-name "${OCI_NAMESPACE}" \
    --bucket-name "${OCI_BUCKET}" \
    --name "${REMOTE_PREFIX}/${artifact}" \
    --file "${BACKUP_DIR}/${artifact}" \
    "${AUTH_ARGS[@]}" \
    --if-none-match '*'
done

printf 'Uploaded verified backup to private OCI Object Storage prefix %s\n' "${REMOTE_PREFIX}"
