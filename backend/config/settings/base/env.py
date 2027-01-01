"""
Single source of truth for environment-derived settings.

Every `text(...)` read lives in this module so the rest of
the settings package can stay focused on derived structure (apps,
middleware, storage backends, beat schedule, etc.).

Names match the Django setting names so values flow through to the
settings module verbatim via `from .env import *` in
`base/__init__.py`. New env vars get added here, organised under the
right comment block.
"""

import os

from config.settings.base.__utils__ import csv, flag, number, running_tests, text

# --- Django core ---
SECRET_KEY = text('DJANGO_SECRET_KEY', 'django-insecure-change-me')
# Public base URL for absolute links served from the backend (avatar
# images, deep links in emails, etc.). Override in env per deployment
# — defaults to the local dev backend.
SITE_URL = text('SITE_URL', 'http://localhost:8011').rstrip('/')
# Public base URL for the user-facing frontend. Used to build absolute
# redirect URLs handed off to third-party hosted flows (Stripe Checkout
# success/cancel, customer portal return, etc.). Override in env per
# deployment — defaults to the local Vite dev server.
FRONTEND_URL = text(
    'FRONTEND_URL',
    'http://localhost:5173',
).rstrip('/')
# Public base URL for the team frontend (`frontend/apps/team`) — where a
# professional-mode project lives. A link into a project is built on
# this or on `FRONTEND_URL` by the project's mode; see
# `apps.notifications.utils.links.app_base`.
TEAM_APP_URL = text(
    'TEAM_APP_URL',
    'http://localhost:5176',
).rstrip('/')
# The apps this deployment runs, comma-separated: `user`, `team`, `admin`.
# A self-hosted Blacksmith Studio runs `team` alone. Read through
# `utils.instance.Instance`, never here.
INSTANCE_APPS = text('INSTANCE_APPS', 'team')
# The second domain outside apps' screens are served on, each app on its own subdomain (`<app>.<APPS_DOMAIN>`), with
# its port in development: `apps.localhost:8011`. Empty: outside apps do not run here.
APPS_DOMAIN = text('APPS_DOMAIN').strip().lower()
# Every outside app's own origin, which the server answers for.
APPS_ALLOWED_HOSTS = [f'.{APPS_DOMAIN.split(":")[0]}'] if APPS_DOMAIN else []
# Shared with the apps' egress proxy (`infra/egress`, `EGRESS_APPS`), which asks Studio whether an app's backend may
# reach a host. Empty: no backend reaches outside.
APP_EGRESS_KEY = text('APP_EGRESS_KEY', '')
# The names this server's environment sets, read once at start: each wins
# over what the setup wizard saved (`utils.instance.InstanceValues`). Tests
# run as if the environment set none.
SERVER_SET_NAMES = (
    frozenset() if running_tests() else frozenset(name for name, value in os.environ.items() if value.strip())
)
# Public base URL for the platform console (`frontend/apps/admin`) —
# where an operational alert points.
ADMIN_APP_URL = text(
    'ADMIN_APP_URL',
    'http://localhost:3000',
).rstrip('/')
# --- Database ---
# Prefer `DATABASE_URL` (the prod default — wires up everything in one
# string). When unset, falls through to the five DB_* vars (used by
# the dev compose file). When DB_NAME is also blank, the SQLite
# fallback in `base/database.py` kicks in.
DATABASE_URL = text('DATABASE_URL')
DB_NAME = text('DB_NAME')
DB_USER = text('DB_USER', 'blacksmith')
DB_PASSWORD = text('DB_PASSWORD')
DB_HOST = text('DB_HOST', 'postgres')
DB_PORT = text('DB_PORT', '5432')
# Set true when the DB is reached through a transaction-pooling PgBouncer
# (POOL_MODE=transaction). psycopg3's server-side prepared statements and
# named cursors break under transaction pooling, so `base/database.py`
# disables them and drops persistent connections when this is on. Leave
# false for a direct connection or a session-mode pooler.
DB_TRANSACTION_POOLER = flag('DB_TRANSACTION_POOLER')

# --- Email transport (Amazon SES) ---
# Dev defaults to Django's console backend (no real send — emails are
# written to stdout). Production sets `EMAIL_BACKEND` to the SMTP
# backend and points the host / login / password at SES's SMTP endpoint.
# Switching providers is a settings change, not a code change — the
# rest of the email path goes through `EmailMultiAlternatives`.
EMAIL_BACKEND = text(
    'EMAIL_BACKEND',
    'django.core.mail.backends.console.EmailBackend',
)
EMAIL_HOST = text('EMAIL_HOST', 'email-smtp.eu-north-1.amazonaws.com')
EMAIL_PORT = number('EMAIL_PORT', 587)
EMAIL_USE_TLS = flag('EMAIL_USE_TLS', default=True)
EMAIL_HOST_USER = text('EMAIL_HOST_USER')
EMAIL_HOST_PASSWORD = text('EMAIL_HOST_PASSWORD')
DEFAULT_FROM_EMAIL = text(
    'DEFAULT_FROM_EMAIL',
    'Blacksmith Studio <no-reply@localhost>',
)
EMAIL_TIMEOUT = number('EMAIL_TIMEOUT', 15)

# --- Celery / Redis ---
CELERY_BROKER_URL = text('CELERY_BROKER_URL', 'redis://localhost:6379/0')
CELERY_RESULT_BACKEND = text(
    'CELERY_RESULT_BACKEND',
    'redis://localhost:6379/0',
)

# --- Linked machines (apps.machines) ---
# The agent a linked server runs.
MACHINE_AGENT_IMAGE = text('MACHINE_AGENT_IMAGE', 'ghcr.io/oluwatobimaxwell/blacksmith-machine-agent:latest')
# Where that agent connects to: our API, as a server reaches it. `SITE_URL` everywhere but local development, where
# `localhost` inside the agent's container is the container, and the host is `http://host.docker.internal:8011`.
MACHINE_AGENT_URL = text('MACHINE_AGENT_URL', SITE_URL).rstrip('/')
# Where the model's provider fetches a picture sent in a chat: our API, as the internet reaches it. `SITE_URL` by
# default. On a laptop's address no link is made and the agent opens the picture's file instead; a tunnel's address
# here tries the links locally.
CHAT_PICTURE_URL = text('CHAT_PICTURE_URL', SITE_URL).rstrip('/')

# --- Agent sandboxes (apps.sandboxes) ---
# Whether a teammate's run gets a container of its own. Off by
# default: starting one needs the Docker API, which is root-equivalent
# on the host until a launcher service holds it instead. With this off
# the agent runs beside us over the shared sidecar, exactly as before.
AGENT_SANDBOXES_ENABLED = flag('AGENT_SANDBOXES_ENABLED', default=False)

# Whether installed Studio apps get their hosted backend. Off where the stack has no app-server image, apps network
# or egress proxy, so a backend never starts on the sandbox network.
APP_BACKENDS_ENABLED = flag('APP_BACKENDS_ENABLED', default=True)

# The mode a new project starts in: Flow, the way projects are moving to. Test baseline: sprints, which most of the
# suite was written against; Flow tests put their project on Flow themselves.
PROJECT_DELIVERY_MODE = 'sprint' if running_tests() else 'flow'
# Where the code reviewer reads a pull request (`ReviewRunsIn`), by the project's mode (`ProjectMode`): in the ticket's
# own chat, beside the work and in its sandbox, or on the codebase worker with a checkout of its own. Test baseline: the
# worker, which the review suite was written against; chat review tests ask for the chat themselves.
_REVIEW_PLACE = 'worker' if running_tests() else 'chat'
CODE_REVIEW_RUNS_IN = {'apprenticeship': _REVIEW_PLACE, 'professional': _REVIEW_PLACE}
# How many sandboxes one workspace may have at once, for now one number
# for every workspace. Flow's Build limit never goes above it.
WORKSPACE_MAX_SANDBOXES = number('WORKSPACE_MAX_SANDBOXES', 4)
# Where a sandbox reaches the git gate: its clone, fetch and push go
# there, and the gate talks to GitHub with a credential the sandbox
# never holds. An address on the sandbox's network, not a public one.
GIT_GATE_URL = text('GIT_GATE_URL', 'http://backend:8000/git-gate')
# Where a sandbox's agent sends model requests, and where the gate sends
# them on. The credential is held here and attached by the gate, so a
# sandbox holds no key its agent could print. The upstream is the same
# endpoint `services/claude_code/server/config.py` names for the shared
# sidecar; the two change together.
MODEL_GATE_URL = text('MODEL_GATE_URL', 'http://backend:8000/model-gate')
#: Where `blacksmith-apps dev`, run in a code chat's sandbox for the apps it works on, reaches Studio.
APPS_DEV_STUDIO_URL = text('APPS_DEV_STUDIO_URL', 'http://backend:8000')
MODEL_GATE_UPSTREAM = text('MODEL_GATE_UPSTREAM', 'https://api.deepseek.com/anthropic')
MODEL_GATE_CREDENTIAL = text('CLAUDE_CODE_AUTH_TOKEN', '')
# Seconds between readings of a working sandbox's CPU and memory, sent to
# the ticket's page. 0 turns the readings off, as tests do.
SANDBOX_WATCH_SECONDS = 0 if running_tests() else number('SANDBOX_WATCH_SECONDS', 3)
# A suspended sandbox keeps its work on its server this many hours, then
# moves to the bucket (or, with none, is discarded). See
# `docs/sandbox-substrate.md`.
SANDBOX_SUSPENDED_HOURS = number('SANDBOX_SUSPENDED_HOURS', 24)
# Past this many GB of suspended sandboxes on a server, the oldest move to
# the bucket first (or, with none, are discarded).
SANDBOX_SUSPENDED_GB = number('SANDBOX_SUSPENDED_GB', 20)

# --- Preview environments (apps.previews) ---
# A project's default branch, live on the preview node. See
# `docs/preview-environments.md`. Off until a preview host and a domain
# exist; with either missing, nothing is offered.
PREVIEWS_ENABLED = flag('PREVIEWS_ENABLED', default=False)
# A registrable domain of its own: never under the one our session
# cookie is scoped to.
PREVIEW_DOMAIN = text('PREVIEW_DOMAIN').lower().strip('.')
# The domain projects deployed to a linked server are served under: `<label>.<server>.<MACHINE_DOMAIN>`. The preview
# domain unless set; `localhost` in local development, whose subdomains all mean this computer.
MACHINE_DOMAIN = text('MACHINE_DOMAIN', PREVIEW_DOMAIN).lower().strip('.')

# --- Connectors (apps.connectors) ---
# A connector's server must be on the public internet, so one cannot be pointed at our own network. Local development
# turns this on to try a server running on this computer.
CONNECTORS_ALLOW_PRIVATE_ADDRESSES = flag('CONNECTORS_ALLOW_PRIVATE_ADDRESSES', default=False)
# A Cloudflare token allowed to edit DNS in MACHINE_DOMAIN's zone, and that zone: each server's wildcard record.
# Without them no record is made, as in local development.
MACHINE_DNS_TOKEN = text('MACHINE_DNS_TOKEN')
MACHINE_DNS_ZONE_ID = text('MACHINE_DNS_ZONE_ID')
PREVIEW_SCHEME = text('PREVIEW_SCHEME', 'https')
PREVIEW_HOST_URL = text('PREVIEW_HOST_URL').rstrip('/')
PREVIEW_HOST_TOKEN = text('PREVIEW_HOST_TOKEN')
PREVIEW_PUSH_DEPLOYS = flag('PREVIEW_PUSH_DEPLOYS', default=True)
PREVIEW_ADDONS = csv('PREVIEW_ADDONS', default=('postgres', 'redis'))
# What a preview's database password and app secrets are derived from.
# Changing it changes them, and a database volume made with the old
# password stops letting the app in.
PREVIEW_SECRET_SEED = text('PREVIEW_SECRET_SEED') or SECRET_KEY
PREVIEW_BUILD_TIMEOUT_SECONDS = number('PREVIEW_BUILD_TIMEOUT_SECONDS', 1500)
# Encrypts values people store with us, such as preview environment
# variables. A Fernet key; derived from the Django secret key when unset,
# so rotating that key without setting this one makes stored values
# unreadable.
FIELD_ENCRYPTION_KEY = text('FIELD_ENCRYPTION_KEY')
PREVIEW_PYTHON_IMAGE = text('PREVIEW_PYTHON_IMAGE', 'python:3.12-slim')
PREVIEW_NODE_IMAGE = text('PREVIEW_NODE_IMAGE', 'node:22-slim')
# Gradle on a JDK: builds a Spring backend and runs it. Its Gradle matches
# the scaffold's wrapper, which the build does not use.
PREVIEW_JAVA_IMAGE = text('PREVIEW_JAVA_IMAGE', 'gradle:9.8.1-jdk21')
PREVIEW_WEB_IMAGE = text('PREVIEW_WEB_IMAGE', 'nginxinc/nginx-unprivileged:1.27-alpine')

# --- Standups (apps.standups) — overnight developer activity digest ---
# Master switch for the whole nightly pipeline (generation + email
# delivery). When off, the hourly beat ticks return immediately, so the
# feature can be dark-shipped and flipped per environment.
STANDUPS_ENABLED = flag('STANDUPS_ENABLED', default=True)
# Local hour (in each org / user's timezone) the hourly ticks act on:
# generation runs at ~02:00 local so the prior day is complete;
# delivery runs at ~07:00 local so recaps land in the morning.
STANDUPS_GENERATION_HOUR = number('STANDUPS_GENERATION_HOUR', 2)
STANDUPS_DELIVERY_HOUR = number('STANDUPS_DELIVERY_HOUR', 7)
# Max random countdown (seconds) applied to each per-project child task
# so a cohort's LLM calls smear across the hour instead of stampeding.
STANDUPS_JITTER_SECONDS = number('STANDUPS_JITTER_SECONDS', 600)

# --- LLM providers (apps.ai) ---
# Each agent declares `model = AIModel(...)`; vendor on the model picks
# the provider class via the providers registry, so swapping an agent
# from Anthropic to OpenAI is a single-line model swap on the agent.
ANTHROPIC_API_KEY = text('ANTHROPIC_API_KEY')
OPENAI_API_KEY = text('OPENAI_API_KEY')
DEEPSEEK_API_KEY = text('DEEPSEEK_API_KEY')
XAI_API_KEY = text('XAI_API_KEY')

# System provider for the agent fleet's CHAT/TEXT calls. Drives the
# `ModelSelector`, agent router, task enrichment — everything that
# picks a chat model outside a `BaseAgent.models` map. `deepseek`
# (default) / `anthropic` / `openai`.
AI_PROVIDER = text('AI_PROVIDER', 'deepseek').lower()

# System provider for VOICE/REALTIME calls. Decoupled from
# `AI_PROVIDER` so the chat fleet can run on DeepSeek while voice runs
# on its own vendor. Wired: `openai` (OpenAI Realtime), `xai` (Grok
# Voice Agent). Defaults to `openai` — the fully-mocked provider in
# tests, and matching `DEFAULT_REALTIME_PROVIDER` in the resolver — so
# an env with the var unset (CI, dev) stays deterministic. Prod selects
# `xai` explicitly via the deploy env var.
REALTIME_PROVIDER = text('REALTIME_PROVIDER', 'openai').lower()

# What decides whether a chat turn reasons before replying, from
# `apps.ai.services.reasoning_decider.DECIDERS`: `llm` asks the
# provider's quick model, `off` leaves it to the fixed rules.
REASONING_DECIDER = text('REASONING_DECIDER', 'llm').lower()

# --- Embeddings (apps.ai) ---
# Drives `SearchableModel` semantic search. Provider class is resolved
# via the embeddings registry; switching vendor is a single env flip.
# Default is `fastembed` — local, ONNX-based, no API key, $0.
EMBEDDING_PROVIDER = text('EMBEDDING_PROVIDER', 'fastembed').lower()
EMBEDDING_MODEL = text('EMBEDDING_MODEL', 'BAAI/bge-small-en-v1.5')
# Must match the dimensions advertised by EMBEDDING_MODEL. The mixin
# reads this to size the pgvector column; changing it after rows are
# embedded requires a re-embed of every row.
EMBEDDING_DIM = number('EMBEDDING_DIM', 384)

# --- Sign-in ---
# How people sign in to a self-hosted instance: `password` (its own accounts) or `firebase`. Blank lets the setup
# wizard choose. Read through `apps.users.services.SignIn`, never here.
SIGN_IN_METHOD = text('SIGN_IN_METHOD')

# --- Firebase Admin ---
# Path to the service-account JSON; the auth service loads it
# explicitly via `credentials.Certificate(...)` and falls back to ADC
# when blank.
GOOGLE_APPLICATION_CREDENTIALS = text('GOOGLE_APPLICATION_CREDENTIALS')

# --- Logging ---
# Everything the app logs goes to stdout at this level. INFO by default
# so the traces that explain a production incident are actually present
# — the previous behaviour (no LOGGING block, Python's `lastResort`
# handler) dropped everything below WARNING.
LOG_LEVEL = text('LOG_LEVEL', 'INFO').upper()
# One line per SQL query. Opt-in rather than tied to DEBUG, because it
# is useful for an afternoon and ruinous as a default.
LOG_SQL = flag('LOG_SQL')


# Seconds a worker keeps a postgres connection for reuse. The web server keeps none.
DB_CONN_MAX_AGE = number('DB_CONN_MAX_AGE', 600)
# The part of the stack this process runs, as `scripts/entrypoint.sh` names and defaults it.
ROLE = text('ROLE', 'web')

# --- Renderer ---
# The service that runs page jobs in a headless browser (`services/renderer`): building the agent's whiteboard edits
# and drawing a board for the agent to see. Without it, the agent cannot draw on whiteboards.
RENDERER_URL = text('RENDERER_URL', '').rstrip('/')
RENDERER_TOKEN = text('RENDERER_TOKEN', '')
# The same service on the sandbox network only, where it opens the app an agent started in its sandbox. Without it,
# the tester can only use a deployed preview.
BOX_BROWSER_URL = text('BOX_BROWSER_URL', '').rstrip('/')
BOX_BROWSER_TOKEN = text('BOX_BROWSER_TOKEN', RENDERER_TOKEN)
