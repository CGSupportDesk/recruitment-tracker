#!/usr/bin/env bash
set -euo pipefail

# Manual Oracle rollout only. This script deliberately refuses to run without
# an explicit maintenance confirmation and a clean, fast-forwardable checkout.
: "${DEPLOY_CONFIRM:?Set DEPLOY_CONFIRM=APPROVED_MAINTENANCE to deploy the Oracle API}"
if [[ "$DEPLOY_CONFIRM" != "APPROVED_MAINTENANCE" ]]; then
  echo 'Refusing deployment: DEPLOY_CONFIRM must equal APPROVED_MAINTENANCE.' >&2
  exit 2
fi

REPO_DIR="${TRUHYRE_REPO_DIR:-/srv/truhyre/repository}"
BRANCH="${TRUHYRE_BRANCH:-main}"
COMPOSE_FILE="$REPO_DIR/backend/docker-compose.yml"
RESUME_STORAGE_HOST_PATH="${RESUME_STORAGE_HOST_PATH:-/mnt/truhyre-resumes}"

if [[ ! -d "$REPO_DIR/.git" || ! -f "$COMPOSE_FILE" || ! -f "$REPO_DIR/backend/.env" ]]; then
  echo 'Refusing deployment: repository, backend compose file or backend/.env is missing.' >&2
  exit 2
fi
if [[ -n "$(git -C "$REPO_DIR" status --porcelain)" ]]; then
  echo 'Refusing deployment: the Oracle checkout has uncommitted changes.' >&2
  exit 2
fi
if [[ ! -d "$RESUME_STORAGE_HOST_PATH" || ! -w "$RESUME_STORAGE_HOST_PATH" ]]; then
  echo "Refusing deployment: resume storage path is missing or not writable: $RESUME_STORAGE_HOST_PATH" >&2
  exit 2
fi
if [[ -n "${RESUME_STORAGE_MOUNTPOINT:-}" ]] && ! mountpoint -q "$RESUME_STORAGE_MOUNTPOINT"; then
  echo "Refusing deployment: expected resume volume is not mounted at $RESUME_STORAGE_MOUNTPOINT" >&2
  exit 2
fi

git -C "$REPO_DIR" fetch origin "$BRANCH"
git -C "$REPO_DIR" merge --ff-only "origin/$BRANCH"

docker compose -f "$COMPOSE_FILE" build api worker
docker compose -f "$COMPOSE_FILE" run --rm api python scripts/apply_migrations.py
docker compose -f "$COMPOSE_FILE" up -d api worker caddy
docker compose -f "$COMPOSE_FILE" ps
curl --fail --silent --show-error --max-time 10 http://127.0.0.1:8000/ready >/dev/null
echo 'Oracle API deployment completed and local readiness is healthy.'
