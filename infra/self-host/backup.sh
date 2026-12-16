#!/usr/bin/env bash
# Backs up this Blacksmith Studio: the database, when it is Studio's own, and
# .env, whose encryption key opens every secret the setup wizard saved. Your
# own database and the uploads in your bucket are backed up where they live.
#
#   ./backup.sh [folder]        (default: ./backups)
#
# Restore: put .env back, start postgres alone (docker compose up -d postgres),
# then: gunzip -c database.sql.gz | docker compose exec -T postgres psql -U blacksmith blacksmith
set -euo pipefail
cd "$(dirname "$0")"

target="${1:-backups}/$(date -u +%Y%m%d-%H%M%S)"
mkdir -p "$target"
chmod 700 "$target"
if grep -q '^COMPOSE_PROFILES=.*database' .env; then
  docker compose exec -T postgres pg_dump -U blacksmith --clean --if-exists blacksmith | gzip >"$target/database.sql.gz"
else
  echo "The database is your own: back it up with its provider. Saving .env only."
fi
cp .env "$target/env"
chmod 600 "$target/env"
echo "Backed up to $target."
