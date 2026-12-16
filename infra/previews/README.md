# Preview node

Runs apprentices' apps. One machine, apart from the platform's nodes,
running `docker-compose.yml` here with plain `docker compose`. Not as a
Dokploy app: adding a server to Dokploy installs Dokploy's own Traefik
on 80 and 443, which `preview-edge` needs. Design:
`docs/preview-environments.md`. Setting up, moving to another server,
changing the domain, rotating secrets and fixing problems:
`docs/preview-node-runbook.md`.

## One-time node setup

`setup-node.sh` does steps 1 and 3 (and installs Docker if missing):
`sudo bash infra/previews/setup-node.sh` on the node.

1. **gVisor.** Install `runsc` and make it the daemon's default runtime,
   so every preview container and every build step runs under it:

   ```json
   // /etc/docker/daemon.json
   {
     "default-runtime": "runsc",
     "runtimes": { "runsc": { "path": "/usr/local/bin/runsc" } }
   }
   ```

   The three services in the compose file pin `runtime: runc`.
   `PREVIEW_RUNTIME=runsc` also sets the runtime explicitly on everything
   the host starts, so a daemon without the default still gets it right.
2. **DNS.** A registrable domain of its own, never under
   `blacksmithexp.dev` (our session cookie's domain). Two records to the
   node: `*.<PREVIEW_DOMAIN>` and `<PREVIEW_HOST_API_DOMAIN>`.
3. **Firewall.** 80 and 443 open. Nothing else.
4. **GitHub App.** Subscribe the App to the **Push** event, so pushes to
   the default branch redeploy.

## Deploying

`.github/workflows/deploy-preview-node.yml` does it: it copies the files
the node builds from to the server, runs `setup-node.sh` the first time
(when gVisor is not yet the default runtime), writes `.env` from the
repository's settings, then runs `docker compose up -d --build` and checks
the API answers. It runs on a push to `main` that touches the node's
files, and by hand from the Actions tab. What it needs, and every other
step (DNS, the main app's settings), is in `docs/preview-node-runbook.md`.

By hand, from a copy of this repository on the node:

```bash
cd infra/previews
cp .env.example .env   # fill it in; see below
docker compose up -d --build
```

## Environment (`infra/previews/.env` on the node, written by the workflow)

| Variable | Meaning |
|---|---|
| `PREVIEW_DOMAIN` | e.g. `blacksmith.run`; previews answer on `<name>-<id>.<domain>` |
| `PREVIEW_HOST_API_DOMAIN` | where the backend reaches the host, e.g. `previews-api.blacksmithexp.dev` |
| `PREVIEW_HOST_TOKEN` | shared with the backend; long and random |
| `PREVIEW_ACME_EMAIL` | Let's Encrypt account |
| `PREVIEW_DNS_PROVIDER` | Traefik's DNS provider name, e.g. `cloudflare` |
| provider credentials | in Traefik's names, e.g. `CF_DNS_API_TOKEN` |
| `PREVIEW_APP_URL` | where a paused or missing preview's page links (the app) |
| `PREVIEW_RUNTIME` | `runsc` (default) or empty for the daemon default |
| `PREVIEW_APP_CPUS`, `PREVIEW_APP_MEMORY_MB` | per app container, when a release names no size |
| `PREVIEW_MAX_APP_CPUS` (2), `PREVIEW_MAX_APP_MEMORY_MB` (2048) | the most a plan's preview size can ask for |
| `PREVIEW_POSTGRES_MEMORY_MB`, `PREVIEW_REDIS_MEMORY_MB` | per addon; Redis by size when one is named |
| `PREVIEW_MAX_REDIS_MEMORY_MB` (256) | the most a size's Redis can ask for |
| `PREVIEW_MEMORY_BUDGET_MB` (0) | what running previews may hold between them; 0 is the node's memory less the reserve. A deploy that does not fit waits for a free slot |
| `PREVIEW_MEMORY_RESERVED_MB` (2048) | memory kept back for builds, this host and anything else on the node |
| `PREVIEW_BUILD_MEMORY_MB`, `PREVIEW_MAX_BUILDS`, `PREVIEW_BUILD_TIMEOUT_SECONDS` | builds |
| `PREVIEW_EGRESS_ALLOW` | hosts a build may reach (package registries) |

Everything else the host reads is in
`backend/services/preview_host/server/config.py`, with its default.

## Backend environment

```
PREVIEWS_ENABLED=true
PREVIEW_DOMAIN=<same as above>
PREVIEW_HOST_URL=https://<PREVIEW_HOST_API_DOMAIN>
PREVIEW_HOST_TOKEN=<same as above>
```

Optional: `PREVIEW_ADDONS` (`postgres,redis`; Redis only where the plan's size has it),
`PREVIEW_PUSH_DEPLOYS` (true), `PREVIEW_SECRET_SEED` (defaults to the
Django secret key; changing it locks every preview out of its database),
`PREVIEW_PYTHON_IMAGE`, `PREVIEW_NODE_IMAGE`, `PREVIEW_JAVA_IMAGE`,
`PREVIEW_WEB_IMAGE`.

Set `FIELD_ENCRYPTION_KEY` (a Fernet key: `python -c "from cryptography.fernet
import Fernet; print(Fernet.generate_key().decode())"`). It seals the
environment variables people store. Without it the key is derived from the
Django secret key, and rotating that would make stored variables unreadable.

## Checking it

```bash
curl -s https://$PREVIEW_HOST_API_DOMAIN/health
curl -s -H "Authorization: Bearer $PREVIEW_HOST_TOKEN" https://$PREVIEW_HOST_API_DOMAIN/environments
docker ps --filter label=blacksmith.preview=env
```

## Running it locally

`docker-compose.dev.yml` runs the same three services with plain http,
no gVisor and `preview.localhost` as the domain (every `*.localhost`
name resolves to this machine). See the comment at its top.
