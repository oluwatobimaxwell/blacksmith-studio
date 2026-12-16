# Preview environments

**Status:** built, dark behind `PREVIEWS_ENABLED` · **Substrate:**
`apps/previews/`, `backend/services/preview_host/`, `infra/previews/` ·
**Revises:** the "Not hosting" non-goal in `docs/blueprints/README.md`

A project gets one live copy of its default branch at
`<name>-<id>.<PREVIEW_DOMAIN>`, rebuilt on every push, on a node of its
own. Blueprint projects only for now; the pipeline does not know that.

## Decisions

- **Two questions decide whether a project can have one.**
  `PreviewEligibility` (today: from a blueprint, scaffold written) and
  `RecipeResolver` (today: `BlueprintRecipe`, from the build's shape and
  framework). Another kind of project is a new recipe, e.g. the repo's
  own Dockerfile. Nothing else changes.
- **A recipe produces a plan, not a container.** Files for the build
  context (a multi-stage Dockerfile), the targets to build, and the
  services to run: name, port, the paths routed to it, env, health
  check. The host runs any plan.
- **The preview host holds the node's Docker socket**, like the
  launcher, and decides everything about a container except what the
  plan says: runtime, limits, names, networks, labels. Its own config
  is env, read once.
- **Isolation.** One `internal` network per environment: the app,
  Postgres and Redis, and nothing else. No route out. The edge Traefik
  is connected to each network to reach it; previews share no network
  with each other. gVisor (`PREVIEW_RUNTIME=runsc`) on the node. Caps
  dropped, no new privileges, CPU, memory and pid limits on every
  container.
- **A separate registrable domain.** Our session cookie is scoped to
  `.blacksmithexp.dev`; a preview on a subdomain of it could read it.
  Wildcard DNS, wildcard certificate by DNS-01.
- **Source without a credential.** The backend asks GitHub for the
  commit's tarball link, which carries a token good for minutes, and
  hands the host that link.
- **Builds are untrusted too.** `npm install` runs package scripts.
  Build steps run on the build network, whose only way out is the
  node's egress proxy, under the same runtime.
- **Blue/green by health check.** New containers carry the router
  labels from the start; Traefik ignores them until Docker calls them
  healthy. Then the old release goes. A failed release leaves the old
  one serving.
- **Secrets are derived, not stored.** HMAC of `PREVIEW_SECRET_SEED`
  and the environment id. Recreating an environment yields the same
  database password its volume was made with.
- **Sized by the plan.** Each plan names a preview size (CPU, memory,
  database limit, Redis, idle minutes), edited in the admin console. The
  backend sends it with each release; the host holds it to its own
  `PREVIEW_MAX_*` maximums. A database at its limit pauses deploys, with
  one email, until there is room (checked nightly).
- **One reader of the plan.** `PreviewPlan` answers whether a project may
  have a preview, its size and idle time, and whether there is room for
  another live one. A preview it stops allowing is held on the host (a
  visit shows a paused page) and removed after the kept days.
- **Sleep after the size's idle minutes with no deploy and no visit.**
  Containers stop, volumes stay. A visit to a sleeping preview reaches
  the host's waker through Traefik's lowest-priority router, which
  starts that hostname's containers and answers with a page that
  refreshes. Visits are read from the app container's received bytes.
- **Free.** No credits, no quota. One environment per project.
- **Shipping.** A healthy release on a blueprint project stamps
  `Build.live_url` and ships an awaiting build, as a probed URL does.

## Where it shows

- **Sidebar:** a small card at the end of the project sidebar, above the
  footer's line: state, address, and *Manage* (or *Set up*). One icon
  with a status dot when the sidebar is collapsed.
- **Project settings, Code, Preview:** a header every tab shares (status,
  address with copy, Visit, Deploy, branch and rules) over tabs that are
  routes: `overview` (current deployment, each service with its image,
  address, routes, resources, health, restarts and variable names (never
  values), recent deployments, environment), `deployments` and `deployments/:releaseId` (one release, its
  kept build log, redeploy that commit), `logs` (runtime output with
  times, per service, filter, follow) and `settings` for managers (Git,
  domain, sleep, a separate danger zone).
- **Each release keeps** its commit title and author (from the push, or
  GitHub on a manual deploy) and its whole build log, so a failed deploy
  can be read later. A deploy can name an earlier release to build again.
- **Sleep is refused while a deploy runs:** it would stop the release on
  its way in.

## What the blueprint recipe builds

| Shape | Services |
|---|---|
| fullstack | `api` (`/api`, `/admin`), `web` (everything else, and `/static`) |
| backend | `api` (everything) |
| frontend | `web` (everything) |

- Django: `pip install -r requirements.txt gunicorn psycopg[binary]`,
  `DJANGO_ENV=production`, `migrate` before gunicorn.
- Express: Prisma's provider is switched to `postgresql` in the build
  context only; `prisma db push` before `node dist/index.js`.
- Web: the typed client is generated from the backend's schema (it is
  git-ignored), then `vite build` with `VITE_API_URL` set to the
  preview's origin. `tsc` is CI's job, not the preview's.
- Build steps get the runtime environment with stand-ins for the
  secrets (build arguments stay in the image history), plus the common
  "own address" variables (`FRONTEND_URL`, `SITE_URL`, ...). Apprentices'
  production settings refuse to load without them. With the same
  environment as at runtime, a failing `collectstatic` fails the build:
  the app would fail the same way when it started.
- Known gap: Django admin login over https needs
  `CSRF_TRUSTED_ORIGINS`, which the scaffold does not read. The API is
  JWT and unaffected.

## Configuration

Backend (`config/settings/base/env.py`): `PREVIEWS_ENABLED`,
`PREVIEW_DOMAIN`, `PREVIEW_HOST_URL`, `PREVIEW_HOST_TOKEN`,
`PREVIEW_ADDONS`, `PREVIEW_SECRET_SEED`,
`PREVIEW_PUSH_DEPLOYS`, `PREVIEW_BUILD_TIMEOUT_SECONDS`,
`PREVIEW_PYTHON_IMAGE`, `PREVIEW_NODE_IMAGE`, `PREVIEW_JAVA_IMAGE`,
`PREVIEW_WEB_IMAGE`.

Host: see `backend/services/preview_host/server/config.py` and
`infra/previews/README.md`.

## Environment variables

- **The project's, not the preview's.** Set before the first deploy,
  kept when a preview is removed. Per target: `backend` or `frontend`.
- **Sealed at rest** (`utils/secret_box.py`, Fernet, `FIELD_ENCRYPTION_KEY`
  or derived from the Django secret key). A sensitive value never goes
  back to the browser.
- **Backend:** set on the running container. Build steps get the plain
  ones and a stand-in for each sensitive one: build arguments stay in
  the image's history.
- **Frontend:** build arguments, baked into the bundle and so public.
  Names start with `VITE_`; none can be sensitive.
- **The preview's own names** (`DATABASE_URL`, `DJANGO_SECRET_KEY`,
  `VITE_API_URL`, ...) cannot be set: they would cut the app off from
  its own database. The recipe says which they are. They are listed with
  the project's own, with their real values (rebuilt from the addresses
  the last deploy recorded) unless one of the preview's secrets is in it.
- **Applied on the next deploy.** Each release keeps a digest of the
  variables it was built with; a different digest now is the "redeploy
  to apply" notice.
- **Managers only**, at `/api/previews/{project}/variables/`, with
  `.env` import.

## Not in v1

Per-project egress allowlists, more
than one environment per project (branch previews), custom domains,
a repo's own Dockerfile.

Object storage is shown in Settings as coming soon. The chosen design: a
small S3 gateway per preview (`rclone serve s3`) on its private network,
holding our one Contabo key and exposing only `<bucket>/<preview-id>/`,
with per-preview keys derived from the seed. Contabo has no per-bucket
keys, so apps never get a Contabo credential.
