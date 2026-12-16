#!/bin/sh
# Links this server to a Blacksmith Experience workspace: starts a small container that connects out to
# {{ agent_url }} and keeps that connection open. Nothing on this server is opened to the internet.
set -eu

TOKEN="${1:-}"
if [ -z "$TOKEN" ]; then
  echo "Usage: curl -fsSL {{ site_url }}/api/machines/install.sh | sh -s -- <join token>" >&2
  exit 1
fi
if ! command -v docker >/dev/null 2>&1; then
  echo "Docker is not installed. Install it first: https://docs.docker.com/engine/install/" >&2
  exit 1
fi
if ! docker info >/dev/null 2>&1; then
  echo "Docker is installed but this user cannot use it. Run this as root, or as a user in the docker group." >&2
  exit 1
fi

# Where deploys are unpacked, at the same path inside the container as here, so a Compose file's bind mounts mean
# the same place to Docker.
HOME_DIR="${BLACKSMITH_HOME:-/var/lib/blacksmith-experience}"
ROOT="$(docker info -f '{% templatetag openvariable %}.DockerRootDir{% templatetag closevariable %}' 2>/dev/null || echo /var/lib/docker)"

# A runner linked here before keeps the ports its router was given, unless new ones are, so linking again never moves
# the router back onto ports something else on the server holds.
before() {
  docker inspect -f '{% templatetag openvariable %}range .Config.Env{% templatetag closevariable %}{% templatetag openvariable %}println .{% templatetag closevariable %}{% templatetag openvariable %}end{% templatetag closevariable %}' blacksmith-machine 2>/dev/null | sed -n "s/^$1=//p"
}
HTTP_PORT="${BLACKSMITH_HTTP_PORT:-$(before BLACKSMITH_HTTP_PORT)}"
HTTPS_PORT="${BLACKSMITH_HTTPS_PORT:-$(before BLACKSMITH_HTTPS_PORT)}"

echo "Connecting this server to Blacksmith Experience..."
docker rm -f blacksmith-machine >/dev/null 2>&1 || true
# The latest image; one already on this server when it cannot be pulled.
if ! docker pull -q {{ image }} >/dev/null 2>&1 && ! docker image inspect {{ image }} >/dev/null 2>&1; then
  echo "Could not get the Blacksmith Experience image {{ image }}." >&2
  exit 1
fi
docker run -d \
  --name blacksmith-machine \
  --restart unless-stopped \
  -v /var/run/docker.sock:/var/run/docker.sock \
  -v "$ROOT":/docker-root:ro \
  -v blacksmith-machine:/data \
  -v "$HOME_DIR":"$HOME_DIR" \
  -e BLACKSMITH_DEPLOYS="$HOME_DIR/deploys" \
  -e BLACKSMITH_HTTP_PORT="${HTTP_PORT:-80}" \
  -e BLACKSMITH_HTTPS_PORT="${HTTPS_PORT:-443}" \
  -e BLACKSMITH_NODE_ADDRESS="${BLACKSMITH_NODE_ADDRESS:-}" \
  -e BLACKSMITH_URL="{{ agent_url }}" \
  -e BLACKSMITH_JOIN_TOKEN="$TOKEN" \
  {{ image }} >/dev/null

# The agent says whether the link worked; wait for it rather than leave you guessing.
for _ in $(seq 1 30); do
  LOGS="$(docker logs blacksmith-machine 2>&1 || true)"
  case "$LOGS" in
    *"Linked as"*|*"Connected."*)
      echo "Linked. This server shows as online in your workspace settings."
      exit 0 ;;
    *"Not linked:"*)
      echo "$LOGS" | grep "Not linked:" >&2
      docker rm -f blacksmith-machine >/dev/null 2>&1 || true
      exit 1 ;;
  esac
  sleep 1
done
echo "Blacksmith Experience is installed but has not connected yet. Check: docker logs blacksmith-machine" >&2
