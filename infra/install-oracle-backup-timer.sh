#!/usr/bin/env bash
set -euo pipefail

: "${BACKUP_TIMER_CONFIRM:?Set BACKUP_TIMER_CONFIRM=APPROVED_BACKUP_TIMER to install the local backup timer}"
if [[ "${BACKUP_TIMER_CONFIRM}" != "APPROVED_BACKUP_TIMER" ]]; then
  printf 'Refusing timer installation: BACKUP_TIMER_CONFIRM must equal APPROVED_BACKUP_TIMER.\n' >&2
  exit 2
fi

REPO_DIR="${TRUHYRE_REPO_DIR:-/srv/truhyre/repository}"
APP_USER="${TRUHYRE_APP_USER:-truhyre}"
BACKUP_ROOT="${BACKUP_ROOT:-/srv/truhyre/backups}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"
SERVICE_NAME="truhyre-backup.service"
TIMER_NAME="truhyre-backup.timer"

if [[ ! -d "${REPO_DIR}/backend" || ! -f "${REPO_DIR}/infra/backup-oracle.sh" ]]; then
  printf 'Repository does not contain the expected backend and backup script: %s\n' "${REPO_DIR}" >&2
  exit 2
fi
if ! id "${APP_USER}" >/dev/null 2>&1; then
  printf 'Application user does not exist: %s\n' "${APP_USER}" >&2
  exit 2
fi
if [[ ! "${RETENTION_DAYS}" =~ ^[0-9]+$ || "${RETENTION_DAYS}" -lt 1 ]]; then
  printf 'RETENTION_DAYS must be a positive integer.\n' >&2
  exit 2
fi
if [[ "${BACKUP_ROOT}" != /* || "${BACKUP_ROOT}" == "/" || "${BACKUP_ROOT}" == "/var" || "${BACKUP_ROOT}" == "/home" || "${BACKUP_ROOT}" == "/root" ]]; then
  printf 'BACKUP_ROOT must be a dedicated absolute backup directory.\n' >&2
  exit 2
fi

sudo install -d -o "${APP_USER}" -g "${APP_USER}" -m 0700 "${BACKUP_ROOT}"

sudo tee "/etc/systemd/system/${SERVICE_NAME}" >/dev/null <<EOF
[Unit]
Description=truhyre PostgreSQL and private resume backup
After=postgresql.service
Wants=postgresql.service

[Service]
Type=oneshot
User=${APP_USER}
WorkingDirectory=${REPO_DIR}/backend
ExecStart=/usr/bin/bash -c 'set -a; . ${REPO_DIR}/backend/.env; set +a; export BACKUP_ROOT=${BACKUP_ROOT}; export RETENTION_DAYS=${RETENTION_DAYS}; exec /usr/bin/env bash ${REPO_DIR}/infra/backup-oracle.sh'
NoNewPrivileges=true
PrivateTmp=true
EOF

sudo tee "/etc/systemd/system/${TIMER_NAME}" >/dev/null <<EOF
[Unit]
Description=Daily truhyre backup timer

[Timer]
OnCalendar=*-*-* 02:30:00 UTC
RandomizedDelaySec=30m
Persistent=true
Unit=${SERVICE_NAME}

[Install]
WantedBy=timers.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable --now "${TIMER_NAME}"
sudo systemctl is-enabled "${TIMER_NAME}" >/dev/null
printf 'Installed %s with local backup root %s and %s-day retention.\n' "${TIMER_NAME}" "${BACKUP_ROOT}" "${RETENTION_DAYS}"
