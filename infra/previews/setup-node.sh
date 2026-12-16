#!/usr/bin/env bash
# One-time setup of a preview node (docs/preview-node-runbook.md). Run as
# root on the node itself: installs Docker if missing, gVisor as the
# daemon's default runtime, and a firewall that leaves only SSH, 80 and 443
# open. With SHARED_SERVER=true (a server that also runs Dokploy), gVisor
# is only registered and the firewall is left alone.
set -euo pipefail

if ! command -v docker >/dev/null; then
  echo "→ Installing Docker"
  curl -fsSL https://get.docker.com | sh
fi

echo "→ Installing gVisor (runsc)"
apt-get update -qq
apt-get install -y -qq ca-certificates curl gnupg ufw
curl -fsSL https://gvisor.dev/archive.key | gpg --dearmor --yes -o /usr/share/keyrings/gvisor-archive-keyring.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/gvisor-archive-keyring.gpg] https://storage.googleapis.com/gvisor/releases release main" \
  > /etc/apt/sources.list.d/gvisor.list
apt-get update -qq
apt-get install -y -qq runsc

RUNSC=$(command -v runsc)
if [ "${SHARED_SERVER:-false}" = true ]; then
  # Other software (Dokploy) runs here too: gVisor is registered, not made
  # the default, so its containers keep the real kernel. The preview host
  # still names it for every app and database it starts; builds run on
  # the default runtime. The firewall is left as it is.
  echo "→ Registering gVisor (shared server: not the default)"
  if [ -s /etc/docker/daemon.json ] && ! grep -q runsc /etc/docker/daemon.json; then
    echo "!! /etc/docker/daemon.json already has settings. Add this key to it by hand, then rerun:"
    echo "   \"runtimes\": { \"runsc\": { \"path\": \"$RUNSC\" } }"
    exit 1
  fi
  cat > /etc/docker/daemon.json <<JSON
{
  "runtimes": { "runsc": { "path": "$RUNSC" } }
}
JSON
  systemctl restart docker
else
  echo "→ Making gVisor the default runtime"
  if [ -s /etc/docker/daemon.json ] && ! grep -q '"default-runtime"' /etc/docker/daemon.json; then
    echo "!! /etc/docker/daemon.json already has settings. Add these two keys to it by hand, then rerun:"
    echo "   \"default-runtime\": \"runsc\", \"runtimes\": { \"runsc\": { \"path\": \"$RUNSC\" } }"
    exit 1
  fi
  cat > /etc/docker/daemon.json <<JSON
{
  "default-runtime": "runsc",
  "runtimes": { "runsc": { "path": "$RUNSC" } }
}
JSON
  systemctl restart docker

  echo "→ Firewall: SSH, 80 and 443 only"
  ufw allow OpenSSH
  ufw allow 80/tcp
  ufw allow 443/tcp
  ufw --force enable
fi

echo "→ Checking"
docker info --format 'default runtime: {{.DefaultRuntime}}'
docker run --rm --runtime runsc hello-world >/dev/null && echo "gVisor runs containers: ok"
