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
RESUME_STORAGE_HOST_PATH="${RESUME_STORAGE_HOST_PATH:-/var/lib/truhyre/resumes}"
DEPLOY_MODE="${ORACLE_DEPLOY_MODE:-auto}"
ORACLE_CORS_ORIGIN="${TRUHYRE_CORS_ORIGIN:-https://truhyre.theclosinggap.net}"
SYSTEMD_ENV_FILE="${TRUHYRE_SYSTEMD_ENV_FILE:-/etc/truhyre/backend.env}"

if [[ ! -d "$REPO_DIR/.git" || ! -f "$COMPOSE_FILE" ]]; then
  echo 'Refusing deployment: repository or backend compose file is missing.' >&2
  exit 2
fi
if [[ "$DEPLOY_MODE" == "docker" && ! -f "$REPO_DIR/backend/.env" ]]; then
  echo 'Refusing Docker deployment: backend/.env is missing.' >&2
  exit 2
fi
if [[ "$DEPLOY_MODE" == "systemd" && ! -f "$SYSTEMD_ENV_FILE" ]]; then
  echo "Refusing systemd deployment: environment file is missing: $SYSTEMD_ENV_FILE" >&2
  exit 2
fi
if [[ "$DEPLOY_MODE" == "auto" && ! -f "$REPO_DIR/backend/.env" && ! -f "$SYSTEMD_ENV_FILE" ]]; then
  echo 'Refusing deployment: no backend/.env or systemd environment file is present.' >&2
  exit 2
fi
if [[ -n "$(git -c "safe.directory=$REPO_DIR" -C "$REPO_DIR" status --porcelain)" ]]; then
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

git -c "safe.directory=$REPO_DIR" -C "$REPO_DIR" fetch origin "$BRANCH"
git -c "safe.directory=$REPO_DIR" -C "$REPO_DIR" merge --ff-only "origin/$BRANCH"

if [[ "$DEPLOY_MODE" == "docker" || ( "$DEPLOY_MODE" == "auto" && -x "$(command -v docker || true)" ) ]]; then
  docker compose -f "$COMPOSE_FILE" build api worker
  docker compose -f "$COMPOSE_FILE" run --rm api python scripts/apply_migrations.py
  docker compose -f "$COMPOSE_FILE" up -d api worker caddy
  docker compose -f "$COMPOSE_FILE" ps
elif [[ "$DEPLOY_MODE" == "systemd" || ( "$DEPLOY_MODE" == "auto" && -f /etc/systemd/system/truhyre-api.service && -f /etc/systemd/system/truhyre-worker.service ) ]]; then
  if [[ "$(id -u)" -ne 0 ]]; then
    echo 'Refusing systemd deployment: run the guarded script as root or through sudo.' >&2
    exit 2
  fi
  if [[ -f "$SYSTEMD_ENV_FILE" ]]; then
    set -a
    # shellcheck disable=SC1091
    source "$SYSTEMD_ENV_FILE"
    set +a
  fi
  runuser -u truhyre -- env PYTHONPATH="/srv/truhyre/venv312/lib/python3.12/site-packages:$REPO_DIR/backend" /usr/bin/python3.12 "$REPO_DIR/backend/scripts/apply_migrations.py"
  systemctl restart truhyre-api.service truhyre-worker.service
  systemctl is-active --quiet truhyre-api.service truhyre-worker.service
else
  echo 'Refusing deployment: no supported Docker or systemd Oracle runtime was detected.' >&2
  exit 2
fi

capacity_gate=0
readiness_is_acceptable() {
  local response status body
  response="$(curl --silent --show-error --max-time 10 -w $'\n%{http_code}' http://127.0.0.1:8000/ready)" || return 1
  status="${response##*$'\n'}"
  body="${response%$'\n'*}"
  if [[ "$status" == '200' ]]; then
    capacity_gate=0
    return 0
  fi
  if [[ "$status" == '503' ]] && python3 -c 'import json, sys; data=json.loads(sys.argv[1]); checks=data.get("checks", {}); raise SystemExit(not (data.get("status") == "not_ready" and checks.get("database") == "ok" and checks.get("migrations") == "ok" and checks.get("redis") == "ok" and checks.get("resume_storage") == "ok" and checks.get("resume_storage_capacity") == "unavailable"))' "$body"; then
    capacity_gate=1
    return 0
  fi
  return 1
}

for attempt in $(seq 1 30); do
  if readiness_is_acceptable; then
    break
  fi
  sleep 1
done

if ! readiness_is_acceptable; then
  echo 'Oracle API deployment failed: local readiness did not become healthy, or the documented capacity-only exception was not the sole remaining issue.' >&2
  exit 1
fi

cors_headers="$(curl --silent --show-error --max-time 10 -D - -o /dev/null -X OPTIONS \
  -H "Origin: ${ORACLE_CORS_ORIGIN}" \
  -H 'Access-Control-Request-Method: GET' \
  -H 'Access-Control-Request-Headers: Authorization,Content-Type,Range' \
  http://127.0.0.1:8000/api/v1/presence)"
if ! grep -Eq '^HTTP/[0-9.]+ 200' <<<"${cors_headers}" \
  || ! grep -Eiq "^access-control-allow-origin:[[:space:]]*${ORACLE_CORS_ORIGIN//./\\.}[[:space:]]*$" <<<"${cors_headers}" \
  || ! grep -Eiq '^access-control-allow-headers:' <<<"${cors_headers}" \
  || ! grep -Eiq '(^|[,:])[[:space:]]*Range([,:]|[[:space:]]|$)' <<<"$(grep -i '^access-control-allow-headers:' <<<"${cors_headers}")"; then
  echo 'Oracle API deployment failed: local range-CORS preflight did not allow the configured origin and Range header.' >&2
  exit 1
fi

if [[ "$capacity_gate" == '1' ]]; then
  echo "Oracle API deployment completed with capacity-only readiness exception and range-CORS preflight (attempt ${attempt})."
else
  echo "Oracle API deployment completed with healthy readiness and range-CORS preflight (attempt ${attempt})."
fi
exit 0
