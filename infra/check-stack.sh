#!/usr/bin/env bash
# What an install would find out about infra/self-host/docker-compose.yml, found out
# here instead: that the file parses with every required variable set,
# and that every image it names is one release.yml builds. STACK, DEPLOY
# and TAG_VARIABLE point it at another pair. SWARM=true also reads the file
# as `docker stack deploy` does, which refuses keys Compose accepts. The second check exists
# because a service once named an image nothing built, and the pull was
# retried forever while the service sat listed with no container.
set -euo pipefail
cd "$(dirname "$0")/.."

STACK=${STACK:-infra/self-host/docker-compose.yml}
DEPLOY=${DEPLOY:-.github/workflows/release.yml}
TAG_VARIABLE=${TAG_VARIABLE:-BLACKSMITH_VERSION}
TAG=ci-check

# The stack's `:?` variables, stubbed — this proves the file, not the
# environment. Everything else has a default in the file.
export "$TAG_VARIABLE=$TAG"
while read -r name; do
  export "$name=stub"
done < <(grep -oE '\$\{[A-Z_]+:\?' "$STACK" | sed -E 's/\$\{([A-Z_]+):\?/\1/' | sort -u)

echo "→ Parsing $STACK"
# Optional variables default to blank and compose says so, one line
# each; those are noise here, and real errors are not warnings.
RENDERED=$(docker compose -f "$STACK" config --format json 2> >(grep -v 'level=warning' >&2))

if [ "${SWARM:-}" = true ]; then
  echo "→ Reading $STACK as Swarm does"
  docker stack config -c "$STACK" >/dev/null
fi

status=0
while read -r image; do
  name=${image##*/}; name=${name%%:*}
  if grep -qE "(repository_owner \}\}/|name: )${name}\b" "$DEPLOY"; then
    echo "✓ $name is built by $DEPLOY"
  else
    echo "::error file=$STACK::expects ghcr image '$name' at the deploy sha, but $DEPLOY never builds it"
    status=1
  fi
done < <(jq -r --arg tag "$TAG" '.services[].image | select(endswith(":" + $tag))' <<<"$RENDERED" | sort -u)

exit $status
