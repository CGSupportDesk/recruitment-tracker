#!/usr/bin/env bash
set -Eeuo pipefail

# Non-destructive regression for the optional OCI backup uploader. All OCI
# calls are intercepted by a temporary mock; this test never contacts OCI and
# never uploads candidate data.

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
TEMP_ROOT="$(mktemp -d)"
trap 'rm -rf -- "$TEMP_ROOT"' EXIT

BACKUP_DIR="$TEMP_ROOT/backup"
MOCK_BIN="$TEMP_ROOT/bin"
MOCK_LOG="$TEMP_ROOT/oci.log"
mkdir -p -- "$BACKUP_DIR" "$MOCK_BIN"

printf 'test dump\n' > "$BACKUP_DIR/database.dump"
printf 'safe resume\n' > "$TEMP_ROOT/resume.txt"
tar -czf "$BACKUP_DIR/resumes.tar.gz" -C "$TEMP_ROOT" resume.txt
(cd "$BACKUP_DIR" && sha256sum database.dump resumes.tar.gz > SHA256SUMS)

cat > "$MOCK_BIN/pg_restore" <<'EOF'
#!/usr/bin/env bash
exit 0
EOF

cat > "$MOCK_BIN/oci" <<'EOF'
#!/usr/bin/env bash
set -Eeuo pipefail
case " $* " in
  *" os bucket get "*)
    if [[ "${OCI_MOCK_BUCKET_MODE:-private}" == "public" ]]; then
      printf '{"data":{"public-access-type":"ObjectRead"}}\n'
    else
      printf '{"data":{"public-access-type":"NoPublicAccess"}}\n'
    fi
    ;;
  *" os object list "*)
    if [[ "${OCI_MOCK_BUCKET_MODE:-private}" == "full" ]]; then
      printf '{"data":[{"name":"old-backup","size":21474836480}]}\n'
    else
      printf '{"data":[]}\n'
    fi
    ;;
  *" os object put "*)
    printf 'put\n' >> "${OCI_MOCK_LOG:?}"
    ;;
  *)
    printf 'Unexpected mock OCI command: %s\n' "$*" >&2
    exit 1
    ;;
esac
EOF
chmod +x "$MOCK_BIN/pg_restore" "$MOCK_BIN/oci"

export PATH="$MOCK_BIN:${PATH}"
export OCI_NAMESPACE='test-namespace'
export OCI_BUCKET='test-bucket'
export OCI_MOCK_LOG="$MOCK_LOG"

run_refusal() {
  local expected_message="$1"
  shift
  set +e
  local output
  output="$("$@" 2>&1)"
  local status=$?
  set -e
  [[ "$status" -ne 0 ]] || { printf 'Expected uploader refusal.\n' >&2; exit 1; }
  grep -Fq "$expected_message" <<<"$output" || {
    printf 'Unexpected uploader output:\n%s\n' "$output" >&2
    exit 1
  }
}

rm -f -- "$MOCK_LOG"
OCI_MOCK_BUCKET_MODE=private bash "$SCRIPT_DIR/upload-backup-oci.sh" "$BACKUP_DIR" --dry-run >/dev/null
[[ ! -e "$MOCK_LOG" ]] || { printf 'Dry-run unexpectedly called object put.\n' >&2; exit 1; }

run_refusal 'OFFSITE_BACKUP_CONFIRM=APPROVED_OFFSITE_BACKUP' \
  env OCI_MOCK_BUCKET_MODE=private bash "$SCRIPT_DIR/upload-backup-oci.sh" "$BACKUP_DIR"
run_refusal 'bucket is not private' \
  env OCI_MOCK_BUCKET_MODE=public bash "$SCRIPT_DIR/upload-backup-oci.sh" "$BACKUP_DIR" --dry-run
run_refusal 'exceeds OCI_MAX_BYTES' \
  env OCI_MOCK_BUCKET_MODE=full bash "$SCRIPT_DIR/upload-backup-oci.sh" "$BACKUP_DIR" --dry-run

OFFSITE_BACKUP_CONFIRM=APPROVED_OFFSITE_BACKUP \
  OCI_MOCK_BUCKET_MODE=private \
  bash "$SCRIPT_DIR/upload-backup-oci.sh" "$BACKUP_DIR" >/dev/null
[[ "$(wc -l < "$MOCK_LOG")" -eq 3 ]] || {
  printf 'Expected three mocked object uploads.\n' >&2
  exit 1
}

printf 'OCI backup uploader safety test passed.\n'
