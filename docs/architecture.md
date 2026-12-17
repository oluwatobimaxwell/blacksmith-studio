# How Studio is built

Studio is one Django backend, one React app and a few small services. On a self-hosted install they all run as containers on one server, from one Compose file ([`infra/self-host/docker-compose.yml`](../infra/self-host/docker-compose.yml)).

## The pieces

| Container | What it does |
|---|---|
| `web` | Caddy. Serves the team app and sends `/api/`, `/ws/` and the admin to the backend. Takes an HTTPS certificate when the install has a domain. |
| `backend` | Django on Daphne: the REST API and the websockets the app's live updates come over. It also serves the git gate and the model gate the sandboxes use. |
| `worker` | Celery's default queue: planning, drafting, emails, scheduled jobs. |
| `codebase` | Celery's codebase queue: clones, code search and the agent's runs. Kept apart so heavy work never slows the default queue. |
| `replies` | Answers comments on pull requests. Reads the repository before it replies. |
| `transfer` | Moves paused sandboxes to the storage bucket and back. |
| `beat` | Celery's scheduler: scans, nightly jobs, clean-ups. |
| `launcher` | Starts the agent's sandboxes and the security scanner as containers, through the server's Docker socket. |
| `renderer` | A headless Chromium that builds and draws the agent's whiteboards. |
| `egress` | The sandboxes' only way out to the internet: a proxy, limited by `EGRESS_ALLOW`. |
| `postgres`, `pgbouncer` | Studio's own database (PostgreSQL 16 with pgvector), behind a pooler. Left out when you use your own database. |
| `redis` | Celery's broker and the websocket channel layer. |

## Where the agent runs

Every agent run gets a sandbox: its own container, with its own clone of the repository and its own CPU and memory limits (`SANDBOX_CPUS`, `SANDBOX_MEMORY_MB`).

The sandbox sits on an internal network with no route to the internet. It holds no keys:

- **Git** goes through the backend's git gate, which talks to GitHub with the GitHub App's credentials.
- **Models** go through the backend's model gate, which adds the provider key.
- **Everything else** (package registries, documentation) goes through the `egress` proxy, and only to the hosts `EGRESS_ALLOW` permits.

A paused sandbox is kept on the server, then moved to the bucket when the server's share fills up (`SANDBOX_SUSPENDED_GB`), and brought back when the session resumes.

## The runner, for deploys

Studio deploys to your own servers through the runner: a small container you install on each server with one command from Settings → Machines. It connects out to Studio and keeps that connection open, so nothing on the server is opened to the internet. Deploys, logs and health checks go over that connection.

Preview environments can run on a separate preview node ([`infra/previews`](../infra/previews)), which wakes a preview when someone opens it.

## The code

| Folder | What is in it |
|---|---|
| `backend/apps/` | The Django apps: projects, sprints, GitHub, sandboxes, deployments, security, connectors, the instance setup and the rest. |
| `backend/studio/agent/` | The agent: its session, its prompts and its tools, one folder per capability. |
| `backend/services/` | The images Studio starts: the coding agent (`claude_code`), the launcher, the security scanner, the renderer, the runner (`machine_agent`) and the preview host. |
| `backend/config/` | Settings, URLs, Celery and ASGI. |
| `frontend/apps/team/` | The app. React, TypeScript and Vite. |
| `frontend/packages/` | Shared code: the UI kit, auth, the generated API client, common screens and the whiteboard. |
| `infra/` | Local development, the self-hosted install, the egress proxy and the preview node. |

The backend's API is described by an OpenAPI schema, and the frontend's client in `frontend/packages/api` is generated from it.
