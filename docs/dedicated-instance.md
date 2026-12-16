# Dedicated instances

A company runs its own copy of Blacksmith Experience on its own servers. It brings its own AI provider keys, nothing is
for sale, credits are counted but never run out, and only the apps it was given are on. The first instances run the team
app alone.

## Decisions

- **They host it.** We ship images and a single-server setup; they deploy, upgrade and back it up.
- **Keys are deployment settings.** The same `ANTHROPIC_API_KEY`, `DEEPSEEK_API_KEY`, `AI_PROVIDER` and the rest we set
  today. No keys in the database.
- **Usage is tracked, never limited.** A new `BILLING_MODE=usage`: every AI call is charged to the workspace's ledger as
  today, so usage per person and per project shows up, but no balance check blocks a call, no plan caps apply, and
  nothing can be bought. No payment provider is configured or required.
- **Apps are a deployment setting.** `INSTANCE_APPS=team` (default `user,team,admin`). It decides which app links in
  emails and notifications point to, and which workspace kinds can be created: a team-only instance creates team
  workspaces only.
- **One switch per decision, read through one owner.** `BILLING_MODE` through `apps.billing.mode`; `INSTANCE_APPS`
  through a new `utils/instance.py`. The frontend reads both from one public endpoint, `GET /api/instance/`.
- **Sign-in stays Firebase.** Each instance makes its own Firebase project. A sign-in without Firebase (the password
  endpoints already exist) comes later, if a company asks.

## What changes

### Backend

1. `BILLING_MODE=usage` in `apps.billing.mode` (`is_usage_mode()`):
   - `QuotaService`: the pre-check and the plan gates pass; the charge is still written, and the balance may go below
     zero.
   - Checks `billing.E002`/`E003` accept no provider in usage mode.
   - Checkout, credit purchase and webhook views answer 404 in usage mode.
   - Trial, dunning and welcome-credit jobs skip, as in credit mode.
2. `INSTANCE_APPS` and `utils/instance.py`: `enabled_apps()`, `is_app_enabled(app)`, `workspace_kinds()`.
   - `app_base()` and `ProjectUrls.app` use the team app when the user app is off.
   - Workspace creation refuses a kind the instance does not offer.
3. `GET /api/instance/`, public: `{billing_mode, apps, workspace_kinds}`.

### Team app

- Reads `/api/instance/` once at start.
- Usage mode: the billing section becomes **Usage**: the ledger and the per-member and per-project breakdowns, with no
  plans, top-ups or balance warnings.
- Kind picker shows only the kinds the instance offers; with one, it is skipped.
- Links to the website, the user app or our support address go when those are off.

### Packaging

- `infra/instance/docker-compose.yml`: one server with Postgres (pgvector), Redis, backend, workers, beat, Traefik and
  the team app.
- A team app image that serves the built app and writes its runtime config (`VITE_API_URL`, Firebase) at container
  start, so they need not build it.
- `infra/instance/.env.example` and `docs/dedicated-instance-setup.md`: the domains, Firebase project, GitHub App, SMTP,
  storage and AI keys they need, and how to upgrade and back up.
- Agent sandboxes and previews are off by default (`AGENT_SANDBOXES_ENABLED`, `PREVIEWS_ENABLED`). The Claude Code
  sidecar reads its endpoint and model from settings instead of DeepSeek's.

## Not in this

- Keys per workspace (bring your own key on our own instance).
- The user app, admin app and website on an instance.
- Sign-in without Firebase.
- Licensing, or telling us an instance exists.

## Order

1. Backend: usage mode, instance apps, `/api/instance/`.
2. Team app: usage page, kinds, links.
3. Packaging and the setup guide; a test install on a fresh droplet.
