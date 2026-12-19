#!/usr/bin/env bash
# Upgrades this Blacksmith Studio to the release in .env (BLACKSMITH_VERSION,
# `stable` by default), or to the one named: ./upgrade.sh v1.4.0
# Back up first (./backup.sh). Migrations run when the backend starts.
set -euo pipefail
cd "$(dirname "$0")"

if [ -n "${1:-}" ]; then
  sed -i "s#^BLACKSMITH_VERSION=.*#BLACKSMITH_VERSION=$1#" .env
fi
# The release's own files, so a service it adds runs too. Each lands whole or not at all.
SOURCE="${BLACKSMITH_SOURCE:-https://get.theblacksmith.studio/install}"
for file in docker-compose.yml Caddyfile backup.sh; do
  curl -fsSL "$SOURCE/$file" -o "$file.new" && mv "$file.new" "$file" || { rm -f "$file.new"; echo "Could not download $file; keeping this one." >&2; }
done
chmod +x backup.sh
# Settings a newer release needs that this install was written without.
grep -q '^RENDERER_TOKEN=' .env || printf 'RENDERER_TOKEN=%s\n' "$(head -c 30 /dev/urandom | base64 | tr -d '\n' | tr '+/' '-_')" >>.env
grep -q '^APP_EGRESS_KEY=' .env || printf 'APP_EGRESS_KEY=%s\n' "$(head -c 30 /dev/urandom | base64 | tr -d '\n' | tr '+/' '-_')" >>.env
# The images the launcher starts from, and the database's when it is Studio's own.
COMPOSE_PROFILES="images,$(grep '^COMPOSE_PROFILES=' .env | cut -d= -f2-)" docker compose pull --quiet
docker compose up -d --remove-orphans --wait --wait-timeout 600
docker image prune -f >/dev/null
echo "Upgraded to $(grep '^BLACKSMITH_VERSION=' .env | cut -d= -f2-)."
