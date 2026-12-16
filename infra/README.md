# Infra

| Path | What it is |
|---|---|
| `docker-compose.yml` | Local development: the backend, its workers, Postgres and Redis, with the source bind-mounted |
| `self-host/` | The self-hosted install: its compose file, Caddy, the installer and the web image |
| `egress/` | The proxy every sandbox reaches the internet through |
| `previews/` | A preview node, which runs the apps that previews show |
| `check-stack.sh` | Proves the self-hosted compose file parses and names only images `release.yml` builds |

Configuration for local development goes in `infra/.env`, copied from `.env.example`. Every value has a default, so
a fresh clone runs without one.
