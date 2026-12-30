#!/usr/bin/env bash
set -euo pipefail

# Lightweight Oracle rollout for the 1 GB Always Free VM. This is the fallback
# when Docker is unavailable or too heavy; it keeps PostgreSQL, Redis and the
# application on localhost and exposes only Caddy on 80/443.
: "${DEPLOY_CONFIRM:?Set DEPLOY_CONFIRM=APPROVED_MAINTENANCE to deploy the Oracle API}"
if [[ "$DEPLOY_CONFIRM" != "APPROVED_MAINTENANCE" ]]; then
  echo 'Refusing deployment: DEPLOY_CONFIRM must equal APPROVED_MAINTENANCE.' >&2
  exit 2
fi
: "${POSTGRES_PASSWORD:?Set POSTGRES_PASSWORD to a long random database password}"
: "${JWT_SECRET:?Set JWT_SECRET to a long random signing secret}"

REPO_DIR="${TRUHYRE_REPO_DIR:-/srv/truhyre/repository}"
BRANCH="${TRUHYRE_BRANCH:-main}"
STORAGE_DIR="${RESUME_STORAGE_HOST_PATH:-/var/lib/truhyre/resumes}"
VENV_DIR="${TRUHYRE_VENV_DIR:-/srv/truhyre/venv312}"
APP_USER="${TRUHYRE_APP_USER:-truhyre}"
DNF_TIMEOUT_SECONDS="${DNF_TIMEOUT_SECONDS:-180}"
PYTHON_BIN="${TRUHYRE_PYTHON_BIN:-/usr/bin/python3.12}"

if ! [[ "$DNF_TIMEOUT_SECONDS" =~ ^[1-9][0-9]*$ ]]; then
  echo 'Refusing deployment: DNF_TIMEOUT_SECONDS must be a positive integer.' >&2
  exit 2
fi
if ! command -v timeout >/dev/null 2>&1; then
  echo 'Refusing deployment: the timeout utility is required for bounded package installation.' >&2
  exit 2
fi

# The Always Free E2.1.Micro has only 1 GB RAM. A single large DNF
# transaction can exhaust the guest and leave SSH unavailable. Install each
# package in a bounded transaction so a problematic package fails cleanly and
# the next recovery attempt has a useful diagnostic instead of hanging.
run_dnf_install() {
  local package="$1"
  if rpm -q "$package" >/dev/null 2>&1; then
    echo "${package} is already installed; skipping."
    return 0
  fi
  echo "Installing ${package} (timeout: ${DNF_TIMEOUT_SECONDS}s)..."
  timeout --foreground "${DNF_TIMEOUT_SECONDS}" \
    sudo dnf -y \
      --disablerepo=docker-ce-stable \
      --disablerepo=ol9_ksplice \
      --setopt=install_weak_deps=False \
      --setopt=tsflags=nodocs \
      --setopt=timeout=30 \
      --setopt=retries=1 \
      install "${package}"
}

echo 'Oracle guest resources before package installation:'
free -h || true
df -h / || true

for package in git-core python3.12 python3.12-devel gcc file-libs postgresql-server redis; do
  run_dnf_install "${package}"
done

if [[ ! -x "$PYTHON_BIN" ]]; then
  echo "Required Python interpreter not found at ${PYTHON_BIN}. Set TRUHYRE_PYTHON_BIN or install Python 3.12 before rollout." >&2
  exit 2
fi

if ! sudo -u postgres test -s /var/lib/pgsql/data/PG_VERSION; then
  sudo postgresql-setup --initdb
fi
sudo systemctl enable --now postgresql redis

sudo useradd --system --home-dir /srv/truhyre --shell /sbin/nologin "$APP_USER" 2>/dev/null || true
sudo install -d -o "$APP_USER" -g "$APP_USER" -m 0700 "$STORAGE_DIR"
sudo install -d -o "$APP_USER" -g "$APP_USER" -m 0750 /srv/truhyre

if ! sudo test -d "$REPO_DIR/.git"; then
  sudo git clone --branch "$BRANCH" --single-branch https://github.com/CGSupportDesk/recruitment-tracker.git "$REPO_DIR"
  sudo chown -R "$APP_USER":"$APP_USER" "$REPO_DIR"
else
  sudo git -c safe.directory="$REPO_DIR" -C "$REPO_DIR" fetch origin "$BRANCH"
  sudo git -c safe.directory="$REPO_DIR" -C "$REPO_DIR" merge --ff-only "origin/$BRANCH"
fi

sudo install -d -o "$APP_USER" -g "$APP_USER" "$VENV_DIR"
if [[ ! -x "$VENV_DIR/bin/python" ]]; then
  sudo -u "$APP_USER" "$PYTHON_BIN" -m venv "$VENV_DIR"
fi
if ! sudo -u "$APP_USER" "$VENV_DIR/bin/python" -m pip --version >/dev/null 2>&1; then
  sudo -u "$APP_USER" "$VENV_DIR/bin/python" -m ensurepip --upgrade
fi
sudo -u "$APP_USER" "$VENV_DIR/bin/python" -m pip install --no-cache-dir --upgrade pip
sudo -u "$APP_USER" "$VENV_DIR/bin/pip" install --no-cache-dir -r "$REPO_DIR/backend/requirements.txt"

db_password_sql="${POSTGRES_PASSWORD//\'/\'\'}"
db_password_urlencoded="$($PYTHON_BIN -c 'import sys; from urllib.parse import quote; print(quote(sys.argv[1], safe=""))' "$POSTGRES_PASSWORD")"
if sudo -u postgres psql -tAc "select 1 from pg_roles where rolname = 'truhyre'" | grep -q 1; then
  sudo -u postgres psql -v ON_ERROR_STOP=1 -c "alter role truhyre with login password '${db_password_sql}'"
else
  sudo -u postgres psql -v ON_ERROR_STOP=1 -c "create role truhyre login password '${db_password_sql}'"
fi
if ! sudo -u postgres psql -tAc "select 1 from pg_database where datname = 'truhyre'" | grep -q 1; then
  sudo -u postgres createdb -O truhyre truhyre
fi

sudo install -d -o "$APP_USER" -g "$APP_USER" -m 0750 "$REPO_DIR/backend"
sudo tee "$REPO_DIR/backend/.env" >/dev/null <<EOF
DATABASE_URL=postgresql+asyncpg://truhyre:${db_password_urlencoded}@127.0.0.1:5432/truhyre
REDIS_URL=redis://127.0.0.1:6379/0
JWT_SECRET=${JWT_SECRET}
JWT_EXPIRY_MINUTES=${JWT_EXPIRY_MINUTES:-480}
RESUME_STORAGE_ROOT=${STORAGE_DIR}
MAX_RESUME_BYTES=${MAX_RESUME_BYTES:-15728640}
MAX_BULK_RESUME_COUNT=${MAX_BULK_RESUME_COUNT:-25}
FRONTEND_ORIGINS=${FRONTEND_ORIGINS:-https://truhyre.theclosinggap.net,https://careers.theclosinggap.net}
API_PUBLIC_URL=${API_PUBLIC_URL:-https://api.theclosinggap.net}
PUBLIC_CAREER_RATE_LIMIT=${PUBLIC_CAREER_RATE_LIMIT:-10}
PUBLIC_CAREER_RATE_WINDOW_SECONDS=${PUBLIC_CAREER_RATE_WINDOW_SECONDS:-300}
STAFF_LOGIN_RATE_LIMIT=${STAFF_LOGIN_RATE_LIMIT:-10}
STAFF_LOGIN_RATE_WINDOW_SECONDS=${STAFF_LOGIN_RATE_WINDOW_SECONDS:-300}
BCRYPT_ROUNDS=${BCRYPT_ROUNDS:-10}
CANDIDATE_RETENTION_DAYS=${CANDIDATE_RETENTION_DAYS:-730}
REQUIRE_RESUME_STORAGE_READY=${REQUIRE_RESUME_STORAGE_READY:-true}
# Keep a hard 1 GiB free-space floor and require the approved 50 GiB total
# resume-volume capacity. The total-capacity gate prevents a future rollout
# from presenting an undersized boot disk as production-ready; it does not
# create or resize any Oracle resource.
MIN_RESUME_FREE_BYTES=${MIN_RESUME_FREE_BYTES:-1073741824}
MIN_RESUME_TOTAL_BYTES=${MIN_RESUME_TOTAL_BYTES:-53687091200}
GROQ_API_KEY_1=${GROQ_API_KEY_1:-}
GROQ_API_KEY_2=${GROQ_API_KEY_2:-}
GROQ_MODEL=${GROQ_MODEL:-openai/gpt-oss-20b}
EOF
# systemd reads EnvironmentFile before dropping to the service user. Keep the
# file private while making it readable by the root-owned systemd manager and
# the application group.
sudo chown root:"$APP_USER" "$REPO_DIR/backend/.env"
sudo chmod 0640 "$REPO_DIR/backend/.env"

sudo -u "$APP_USER" bash -lc "cd '$REPO_DIR/backend' && set -a && . ./.env && set +a && '$VENV_DIR/bin/python' scripts/apply_migrations.py"

sudo tee /etc/systemd/system/truhyre-api.service >/dev/null <<EOF
[Unit]
Description=truhyre recruitment API
After=network-online.target postgresql.service redis.service
Wants=network-online.target

[Service]
User=${APP_USER}
WorkingDirectory=${REPO_DIR}/backend
EnvironmentFile=${REPO_DIR}/backend/.env
Environment=PYTHONPATH=${VENV_DIR}/lib/python3.12/site-packages
ExecStart=/usr/bin/python3.12 -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 1
Restart=always
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
EOF

sudo tee /etc/systemd/system/truhyre-worker.service >/dev/null <<EOF
[Unit]
Description=truhyre resume worker
After=network-online.target postgresql.service redis.service
Wants=network-online.target

[Service]
User=${APP_USER}
WorkingDirectory=${REPO_DIR}/backend
EnvironmentFile=${REPO_DIR}/backend/.env
Environment=PYTHONPATH=${VENV_DIR}/lib/python3.12/site-packages
# The Always Free VM has 512 MiB RAM; solo avoids a second prefork Python
# process when only one resume task is permitted at a time.
ExecStart=/usr/bin/python3.12 -m celery -A app.worker.celery_app worker --pool=solo --concurrency=1 --loglevel=INFO
Restart=always
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
EOF

if [[ ! -x /usr/local/bin/caddy ]]; then
  curl --fail --silent --show-error --location \
    'https://caddyserver.com/api/download?os=linux&arch=amd64' \
    --output /tmp/caddy
  sudo install -m 0755 /tmp/caddy /usr/local/bin/caddy
  rm -f /tmp/caddy
fi
sudo install -d -m 0755 /etc/caddy
if command -v firewall-cmd >/dev/null 2>&1; then
  sudo firewall-cmd --permanent --add-service=http
  sudo firewall-cmd --permanent --add-service=https
  sudo firewall-cmd --reload
fi
sudo tee /etc/caddy/Caddyfile >/dev/null <<'EOF'
api.theclosinggap.net {
    header {
        X-Content-Type-Options nosniff
        X-Frame-Options DENY
        Strict-Transport-Security "max-age=31536000; includeSubDomains"
        Referrer-Policy strict-origin-when-cross-origin
        Permissions-Policy "camera=(), microphone=(), geolocation=()"
    }
    reverse_proxy 127.0.0.1:8000
}
EOF
sudo tee /etc/systemd/system/truhyre-caddy.service >/dev/null <<'EOF'
[Unit]
Description=truhyre HTTPS reverse proxy
After=network-online.target truhyre-api.service
Wants=network-online.target

[Service]
User=caddy
WorkingDirectory=/var/lib/caddy
Environment=HOME=/var/lib/caddy
ExecStart=/usr/local/bin/caddy run --config /etc/caddy/Caddyfile --adapter caddyfile
ExecReload=/usr/local/bin/caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile
Restart=always
RestartSec=5
AmbientCapabilities=CAP_NET_BIND_SERVICE
CapabilityBoundingSet=CAP_NET_BIND_SERVICE
NoNewPrivileges=true
StateDirectory=caddy

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable --now truhyre-api truhyre-worker truhyre-caddy
curl --fail --silent --show-error --max-time 10 http://127.0.0.1:8000/ready >/dev/null
echo 'Oracle native deployment completed and local readiness is healthy.'
