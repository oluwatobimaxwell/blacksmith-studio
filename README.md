# Blacksmith Studio

An AI-native software development environment for teams: projects, sprints and tickets, a teammate agent that works
in a sandbox, previews, deploys, security scanning, artifacts and whiteboards.

## Layout

| Folder | What is in it |
|---|---|
| `backend/` | The Django server, its apps in `apps/`, the agent in `studio/` and the images in `services/` |
| `frontend/` | The team app (`apps/team`), the website (`apps/studio-website`) and the shared packages |
| `infra/` | Local development (`docker-compose.yml`), the self-hosted install (`self-host/`), the egress proxy and preview nodes |
| `docs/` | Design specs |

## Running it

```bash
docker compose -f infra/docker-compose.yml up -d   # the backend, its workers, Postgres and Redis
cd frontend && yarn install && yarn dev:team       # the team app on Node 22
```

Self-hosting: `infra/self-host/`.
