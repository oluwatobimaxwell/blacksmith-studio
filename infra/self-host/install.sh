#!/usr/bin/env bash
# Installs a self-hosted Blacksmith Studio on this server.
#
#   curl -fsSL https://get.theblacksmith.studio | bash
#   ./install.sh --domain studio.example.com      (from a copy of this folder)
#
# It checks the server, asks for a domain and a database (Studio's own, or
# the owner's PostgreSQL), writes /opt/blacksmith-studio/.env with generated
# secrets, starts the stack and prints the address and a setup code. Run it
# again to start a stopped install: an existing .env is kept.
set -euo pipefail

INSTALL_DIR="${BLACKSMITH_DIR:-/opt/blacksmith-studio}"
SOURCE="${BLACKSMITH_SOURCE:-https://get.theblacksmith.studio/install}"
PACKAGE_FILES=(docker-compose.yml Caddyfile upgrade.sh backup.sh)
MIN_CPUS=4
MIN_MEMORY_MB=7500
MIN_DISK_GB=25
MIN_COMPOSE=2.20
DOMAIN="${BLACKSMITH_DOMAIN:-}"
DATABASE_URL="${BLACKSMITH_DATABASE_URL:-}"
DATABASE_POOLER="${BLACKSMITH_DATABASE_POOLER:-}"
ASSUME_YES="${BLACKSMITH_YES:-}"
FRESH_ENV=''
LOG=''

# ── output ───────────────────────────────────────────────────────────────
if [ -t 1 ] && [ -z "${NO_COLOR:-}" ]; then
  BOLD=$'\033[1m' DIM=$'\033[2m' GREEN=$'\033[32m' RED=$'\033[31m' YELLOW=$'\033[33m' CYAN=$'\033[36m' RESET=$'\033[0m'
else
  BOLD='' DIM='' GREEN='' RED='' YELLOW='' CYAN='' RESET=''
fi

say() { printf '%s\n' "$*"; }
done_line() { printf '\r\033[K  %s✓%s %-10s %s\n' "$GREEN" "$RESET" "$1" "$2"; }
warn() { printf '  %s!%s %s\n' "$YELLOW" "$RESET" "$*" >&2; }
stop() { printf '\n  %s✗ Stopped:%s %s\n\n' "$RED$BOLD" "$RESET" "$*" >&2; exit 1; }
heading() { printf '\n  %s%s%s\n' "$BOLD" "$1" "$RESET"; }

# Questions come from the terminal even when the script itself arrives on stdin.
ask() {
  local question="$1" answer=''
  if [ -n "$ASSUME_YES" ] || [ ! -r /dev/tty ]; then
    printf '%s\n' "${2:-}"
    return
  fi
  read -r -p "  $question" answer </dev/tty || true
  printf '%s\n' "${answer:-${2:-}}"
}

ask_secret() {
  local answer=''
  [ -r /dev/tty ] || stop "no terminal to ask for $1 on: pass it with --database-url."
  read -r -s -p "  $1" answer </dev/tty || true
  printf '\n' >/dev/tty
  printf '%s\n' "$answer"
}

# Runs a long command with its output in the log, a spinner on the terminal.
run_logged() {
  local label="$1" working="$2"
  shift 2
  "$@" >>"$LOG" 2>&1 &
  local pid=$! frames='-\|/' i=0
  if [ -t 1 ]; then
    while kill -0 "$pid" 2>/dev/null; do
      printf '\r  %s%s%s %-10s %s%s%s' "$CYAN" "${frames:i++%4:1}" "$RESET" "$label" "$DIM" "$working" "$RESET"
      sleep 0.2
    done
    printf '\r\033[K'
  fi
  wait "$pid"
}

# ── options ──────────────────────────────────────────────────────────────
while [ $# -gt 0 ]; do
  case "$1" in
    --domain) DOMAIN="${2:-}"; shift 2 ;;
    --database-url) DATABASE_URL="${2:-}"; shift 2 ;;
    --dir) INSTALL_DIR="${2:-}"; shift 2 ;;
    --yes|-y) ASSUME_YES=1; shift ;;
    *) stop "unknown option $1 (use --domain, --database-url, --dir or --yes)" ;;
  esac
done

# Started as someone else, it runs itself again as root through sudo, with the
# options it was given, from its own file or downloaded again when piped in.
become_root() {
  [ "$(id -u)" -eq 0 ] && return
  command -v sudo >/dev/null 2>&1 || stop "run it as root: sudo is not installed here."
  say "  Blacksmith Studio installs as root: sudo may ask for your password."
  local keep=(
    BLACKSMITH_DIR="$INSTALL_DIR" BLACKSMITH_SOURCE="$SOURCE" BLACKSMITH_DOMAIN="$DOMAIN"
    BLACKSMITH_DATABASE_URL="$DATABASE_URL" BLACKSMITH_DATABASE_POOLER="$DATABASE_POOLER"
    BLACKSMITH_YES="$ASSUME_YES" NO_COLOR="${NO_COLOR:-}"
  )
  if [ -f "${BASH_SOURCE[0]:-}" ]; then
    exec sudo env "${keep[@]}" bash "${BASH_SOURCE[0]}"
  fi
  curl -fsSL "$SOURCE/install.sh" | sudo env "${keep[@]}" bash
  exit
}

# ── steps ────────────────────────────────────────────────────────────────
check_server() {
  [ "$(uname -s)" = "Linux" ] || stop "Blacksmith Studio runs on Linux."
  case "$(uname -m)" in
    x86_64|amd64|aarch64|arm64) ;;
    *) stop "the processor must be x86-64 or ARM64, not $(uname -m)." ;;
  esac
  become_root
  printf '\n  %sBlacksmith Studio%s %sinstaller%s\n\n' "$BOLD" "$RESET" "$DIM" "$RESET"

  local cpus memory_mb disk_gb
  cpus="$(nproc)"
  memory_mb="$(awk '/MemTotal/ {print int($2 / 1024)}' /proc/meminfo)"
  mkdir -p "$INSTALL_DIR"
  LOG="$INSTALL_DIR/install.log"
  : >"$LOG"
  disk_gb="$(df -Pk "$INSTALL_DIR" | awk 'NR == 2 {print int($4 / 1048576)}')"
  [ "$cpus" -ge "$MIN_CPUS" ] || stop "it needs $MIN_CPUS CPUs; this server has $cpus."
  [ "$memory_mb" -ge "$MIN_MEMORY_MB" ] || stop "it needs 8 GB of memory; this server has $((memory_mb / 1024)) GB."
  [ "$disk_gb" -ge "$MIN_DISK_GB" ] || stop "it needs $MIN_DISK_GB GB free; $INSTALL_DIR has $disk_gb GB."
  done_line Server "$(uname -m), $cpus CPUs, $((memory_mb / 1024)) GB memory, $disk_gb GB free"

  if ! command -v runsc >/dev/null 2>&1; then
    warn "gVisor (runsc) is not installed: AI agents' sandboxes run with less isolation."
  fi
}

check_docker() {
  command -v docker >/dev/null 2>&1 || install_docker
  local version compose
  version="$(docker version --format '{{.Server.Version}}' 2>/dev/null)" || stop "Docker is installed but not running. Start it with: systemctl start docker"
  [ "${version%%.*}" -ge 24 ] || stop "it needs Docker Engine 24 or newer; this server has $version."
  compose="$(docker compose version --short 2>/dev/null)" || stop "it needs Docker Compose v2 (the 'docker compose' command)."
  compose="${compose#v}"
  [ "$(printf '%s\n%s\n' "$MIN_COMPOSE" "$compose" | sort -V | head -1)" = "$MIN_COMPOSE" ] \
    || stop "it needs Docker Compose $MIN_COMPOSE or newer; this server has $compose."
  done_line Docker "$version, Compose $compose"
}

install_docker() {
  local distro=''
  # shellcheck disable=SC1091
  [ -r /etc/os-release ] && distro="$(. /etc/os-release && printf '%s' "$ID")"
  case "$distro" in
    ubuntu|debian)
      [ "$(ask 'Docker is not installed. Install it now? [Y/n] ' y)" != "n" ] || stop "install Docker Engine 24+ with Compose v2, then run this again."
      run_logged Docker "installing" sh -c 'curl -fsSL https://get.docker.com | sh' || stop "Docker did not install. See $LOG"
      ;;
    *) stop "install Docker Engine 24+ with Compose v2, then run this again." ;;
  esac
}

# What the world sees the name as: a public resolver, so a stale local cache
# does not report an old address.
resolve() {
  if command -v dig >/dev/null 2>&1; then
    dig +short A "$1" @1.1.1.1 2>/dev/null | grep -E '^[0-9.]+$' | head -1
  else
    getent ahostsv4 "$1" | awk '{print $1; exit}'
  fi
}

choose_domain() {
  if [ -f "$INSTALL_DIR/.env" ]; then
    done_line Domain "kept from $INSTALL_DIR/.env"
    return
  fi
  if [ -z "$DOMAIN" ]; then
    heading "Domain"
    say "  ${DIM}A domain gives the instance HTTPS. Point its A record at this server first.$RESET"
    DOMAIN="$(ask 'Domain, such as studio.example.com (Enter for none): ' '')"
  fi
  DOMAIN="${DOMAIN#http://}"
  DOMAIN="${DOMAIN#https://}"
  DOMAIN="${DOMAIN%%/*}"
  if [ -z "$DOMAIN" ]; then
    done_line Domain "none: plain HTTP at this server's address"
    return
  fi
  local port
  for port in 80 443; do
    if grep -q LISTEN <<<"$(ss -ltn "( sport = :$port )" 2>/dev/null)" \
      && ! grep -q ":$port->" <<<"$(docker ps --format '{{.Ports}}')"; then
      stop "port $port is in use. Caddy needs ports 80 and 443 for the HTTPS certificate."
    fi
  done
  local resolved public
  resolved="$(resolve "$DOMAIN")"
  public="$(curl -fsS --max-time 5 https://api.ipify.org 2>/dev/null || true)"
  if [ -z "$resolved" ]; then
    done_line Domain "$DOMAIN"
    warn "$DOMAIN does not resolve yet. HTTPS starts once it points at this server."
  elif [ -n "$public" ] && [ "$resolved" != "$public" ]; then
    done_line Domain "$DOMAIN"
    warn "$DOMAIN points at $resolved, not this server ($public). HTTPS starts once it points here."
  else
    done_line Domain "$DOMAIN points here"
  fi
}

choose_database() {
  if [ -f "$INSTALL_DIR/.env" ]; then
    done_line Database "kept from $INSTALL_DIR/.env"
    return
  fi
  if [ -z "$DATABASE_URL" ] && [ -z "$ASSUME_YES" ]; then
    heading "Database"
    say "    1  Studio's own PostgreSQL, on this server (recommended)"
    say "    2  Your own PostgreSQL 15 or newer, with the pgvector extension"
    if [ "$(ask 'Choose [1]: ' 1)" = "2" ]; then
      say "  ${DIM}Such as postgresql://user:password@db.example.com:5432/blacksmith?sslmode=require$RESET"
      DATABASE_URL="$(ask_secret 'Connection URL (hidden): ')"
      [ -n "$DATABASE_URL" ] || stop "no connection URL given."
      if [ "$(ask 'Does it go through PgBouncer in transaction mode? [y/N] ' n)" = "y" ]; then
        DATABASE_POOLER=1
      fi
    fi
  fi
  if [ -z "$DATABASE_URL" ]; then
    done_line Database "Studio's own PostgreSQL"
    return
  fi
  case "$DATABASE_URL" in
    postgres://*|postgresql://*) ;;
    *) stop "the connection URL must start with postgresql://" ;;
  esac
  case "$DATABASE_URL" in
    *"'"*) stop "the connection URL cannot contain a single quote: URL-encode it as %27." ;;
  esac
  done_line Database "your own, at $(sed -E 's#^[a-z]+://([^@]*@)?([^/?]+).*#\2#' <<<"$DATABASE_URL") (checked once the images are in)"
}

fetch_package() {
  local here file
  here="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" 2>/dev/null && pwd || true)"
  for file in "${PACKAGE_FILES[@]}"; do
    if [ -n "$here" ] && [ -f "$here/$file" ]; then
      [ "$here" = "$INSTALL_DIR" ] || cp "$here/$file" "$INSTALL_DIR/$file"
    else
      curl -fsSL "$SOURCE/$file" -o "$INSTALL_DIR/$file" || stop "could not download $file from $SOURCE."
    fi
  done
  chmod +x "$INSTALL_DIR/upgrade.sh" "$INSTALL_DIR/backup.sh"
}

# One setting from the install's .env.
env_value() { grep "^$1=" "$INSTALL_DIR/.env" | cut -d= -f2- || true; }

# Random bytes as URL-safe base64: a 32-byte one is also a Fernet key.
random_key() { head -c "$1" /dev/urandom | base64 | tr -d '\n' | tr '+/' '-_'; }

# Studio's own database, reached through its pooler.
own_database() {
  printf 'DATABASE_URL=postgresql://blacksmith:%s@pgbouncer:5432/blacksmith\nDB_TRANSACTION_POOLER=true\n' "$1"
}

database_settings() {
  if [ -n "$DATABASE_URL" ]; then
    cat <<EOF
COMPOSE_PROFILES=
DATABASE_URL='$DATABASE_URL'
EOF
    [ -z "$DATABASE_POOLER" ] || say "DB_TRANSACTION_POOLER=true"
    return
  fi
  local password
  password="$(random_key 24)"
  cat <<EOF
COMPOSE_PROFILES=database
POSTGRES_PASSWORD=$password
$(own_database "$password")
EOF
}

write_env() {
  local env="$INSTALL_DIR/.env"
  if [ -f "$env" ]; then
    # Written before the database could be the owner's: Studio's own.
    if ! grep -q '^DATABASE_URL=' "$env"; then
      printf '\nCOMPOSE_PROFILES=database\n%s\n' "$(own_database "$(env_value POSTGRES_PASSWORD)")" >>"$env"
    fi
    # Written before the renderer: the token it answers to.
    grep -q '^RENDERER_TOKEN=' "$env" || printf 'RENDERER_TOKEN=%s\n' "$(random_key 30)" >>"$env"
    # Written before the sandbox network's browser had a token apart from the renderer's.
    grep -q '^BOX_BROWSER_TOKEN=' "$env" || printf 'BOX_BROWSER_TOKEN=%s\n' "$(random_key 30)" >>"$env"
    # Written before apps' backends had a proxy of their own: the key it shares with Studio.
    grep -q '^APP_EGRESS_KEY=' "$env" || printf 'APP_EGRESS_KEY=%s\n' "$(random_key 30)" >>"$env"
    # Written before Studio's own database had a pooler in front.
    if grep -q '^DATABASE_URL=.*@postgres:5432/' "$env"; then
      sed -i 's#@postgres:5432/#@pgbouncer:5432/#' "$env"
      printf 'DB_TRANSACTION_POOLER=true\n' >>"$env"
    fi
    return
  fi
  local site_url site_address
  if [ -n "$DOMAIN" ]; then
    site_url="https://$DOMAIN"; site_address="$DOMAIN"
  else
    site_url="http://$(hostname -I | awk '{print $1}')"; site_address=":80"
  fi
  umask 077
  cat >"$env" <<EOF
# This Blacksmith Studio's server settings, written by install.sh. Everything
# else (storage, sign-in, AI, GitHub, email) is set in the setup wizard; a
# value here wins over it.

# Which release runs: stable, or a version such as v1.4.0.
BLACKSMITH_VERSION=stable
BLACKSMITH_IMAGES=ghcr.io/oluwatobimaxwell

# The address people open, and what Caddy answers on: the domain (it then
# takes an HTTPS certificate), or :80 for plain HTTP.
SITE_URL=$site_url
SITE_ADDRESS=$site_address

# The database: Studio's own PostgreSQL (the database profile runs it on
# this server), or the owner's own, named by DATABASE_URL alone.
$(database_settings)

# Keep these: the encryption key opens every saved secret.
DJANGO_SECRET_KEY=$(random_key 48)
FIELD_ENCRYPTION_KEY=$(random_key 32)
LAUNCHER_TOKEN=$(random_key 30)
RENDERER_TOKEN=$(random_key 30)
BOX_BROWSER_TOKEN=$(random_key 30)
APP_EGRESS_KEY=$(random_key 30)

# How big an AI agent's sandbox may grow.
SANDBOX_CPUS=2
SANDBOX_MEMORY_MB=4096
EOF
  umask 022
  FRESH_ENV=1
}

# The bundled database's profile, and the images the launcher starts from.
profiles() { printf 'images,%s' "$(env_value COMPOSE_PROFILES)"; }

pull_images() {
  cd "$INSTALL_DIR"
  run_logged Images "pulling, a few minutes the first time" env COMPOSE_PROFILES="$(profiles)" docker compose pull --quiet \
    || stop "the images did not download. See $LOG"
  done_line Images "$(env_value BLACKSMITH_VERSION)"
}

# Run in the backend image before anything starts, so a database that will
# not do says why instead of leaving the backend restarting.
database_check() {
  docker compose run --rm --no-deps -T --entrypoint python backend manage.py check_instance --only "$1"
}

check_database() {
  [ -z "$(env_value COMPOSE_PROFILES)" ] || return 0
  local key found
  for key in database vector_extension; do
    if ! found="$(database_check "$key" 2>>"$LOG")"; then
      # A fresh .env goes, so running the installer again asks again.
      [ -z "$FRESH_ENV" ] || rm -f .env
      printf '\n%s\n' "$found" | sed 's/^/    /' >&2
      stop "your database is not ready for Blacksmith Studio. Fix what it says, then run the installer again."
    fi
  done
  done_line Database "your own: connected, and pgvector can be turned on"
}

start_stack() {
  run_logged Starting "the backend runs its migrations first" docker compose up -d --remove-orphans --wait --wait-timeout 600 || {
    docker compose logs --tail 30 backend 2>&1 | sed 's/^/    /' >&2
    stop "it did not start. The full log: cd $INSTALL_DIR && docker compose logs backend"
  }
  done_line Started "$(docker compose ps --status running -q | wc -l | tr -d ' ') services running"
  local found
  if found="$(docker compose exec -T backend python manage.py check_instance --required 2>>"$LOG")"; then
    done_line Checks "every required check passes"
  else
    printf '%s\n' "$found" | grep -E '^\[FAIL\]|Fix:' | sed 's/^/    /' >&2
    warn "a required check failed: fix what it says, then check again in the setup wizard."
  fi
}

needs_setup() {
  grep -q '"needs_setup": *true' <<<"$(docker compose exec -T backend curl -fsS -H 'Host: backend' http://localhost:8000/api/instance/ 2>/dev/null)"
}

panel_row() { printf '  %s│%s   %s%-*s%s%s│%s\n' "$DIM" "$RESET" "$2" "$(($1 - 3))" "$3" "$RESET" "$DIM" "$RESET"; }

finish() {
  local site_url code='' width=58
  site_url="$(env_value SITE_URL)"
  needs_setup && code="$(docker compose exec -T backend python manage.py setup_code --bare 2>>"$LOG" | tr -d '\r')"
  [ $((${#site_url} + 18)) -le "$width" ] || width=$((${#site_url} + 18))
  local rule
  rule="$(printf '%*s' "$width" '' | sed 's/ /─/g')"

  printf '\n  %s╭%s╮%s\n' "$DIM" "$rule" "$RESET"
  panel_row "$width" "" ""
  if [ -n "$code" ]; then
    panel_row "$width" "$BOLD$GREEN" "Blacksmith Studio is installed"
    panel_row "$width" "" ""
    panel_row "$width" "" "$(printf '%-12s%s' 'Open' "$site_url")"
    panel_row "$width" "$BOLD" "$(printf '%-12s%s' 'Setup code' "$code")"
    panel_row "$width" "" ""
    panel_row "$width" "" "Open the address and enter the code: the setup"
    panel_row "$width" "" "wizard takes you through the rest."
  else
    panel_row "$width" "$BOLD$GREEN" "Blacksmith Studio is running"
    panel_row "$width" "" ""
    panel_row "$width" "" "$(printf '%-12s%s' 'Open' "$site_url")"
  fi
  panel_row "$width" "" ""
  printf '  %s╰%s╯%s\n\n' "$DIM" "$rule" "$RESET"

  if [ -n "$code" ]; then
    say "  ${DIM}Keep the code private: it opens setup. For a new one:$RESET"
    say "  ${DIM}cd $INSTALL_DIR && docker compose exec backend python manage.py setup_code$RESET"
    say ""
  fi
}

check_server
check_docker
choose_domain
choose_database
fetch_package
write_env
pull_images
check_database
start_stack
finish
