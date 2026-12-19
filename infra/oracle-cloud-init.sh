#!/usr/bin/env bash
set -euo pipefail

# Run as the default Ubuntu user on an Oracle Always Free ARM VM.
# Attach and mount a block volume at /srv/truhyre before running this script.
sudo apt-get update
sudo apt-get install -y ca-certificates curl git ufw
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker "$USER"

sudo mkdir -p /srv/truhyre/resumes
sudo chown -R "$USER":"$USER" /srv/truhyre
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw --force enable

echo 'Oracle host prepared. Copy the backend directory to /srv/truhyre/backend, create backend/.env with production secrets, then run:'
echo '  docker compose -f docker-compose.yml up -d --build'
