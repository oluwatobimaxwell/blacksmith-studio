"""
Base Django settings — split across topical modules.

Layout:
    __utils__.py       — how a setting is read from the environment:
                         one spelling for booleans, integers and lists,
                         shared by every module below.
    env.py             — every plain `text(...)` read (single
                         source of truth for variables).
    core.py            — apps, middleware, templates, BASE_DIR, etc.
    database.py        — DATABASE_URL / DB_* / SQLite fall-through.
    logging.py         — console logging for the app + Django.
    observability.py   — Sentry (owns its own env; gated on a DSN
                         being set).
    auth.py            — AUTH_USER_MODEL, password validators, JWT.
    rest_framework.py  — DRF + drf-spectacular.
    storage.py         — media + S3 backend selection (owns its own
                         env).
    attachments.py     — attachment extraction (owns its own env).
    payments.py        — billing mode + payment providers (owns its own
                         env; a provider's switch gates its credentials).
    github.py          — the OAuth grant and the Blacksmith App (owns
                         its own env).
    celery.py          — worker defaults + beat schedule.

`from config.settings.base import *` works exactly as it did when this
was a single file — every uppercase setting is re-exported here.
"""

from .env import *  # noqa: F401, F403
from .core import *  # noqa: F401, F403
from .database import *  # noqa: F401, F403
from .logging import *  # noqa: F401, F403
from .observability import *  # noqa: F401, F403
from .auth import *  # noqa: F401, F403
from .rest_framework import *  # noqa: F401, F403
from .storage import *  # noqa: F401, F403
from .attachments import *  # noqa: F401, F403
from .payments import *  # noqa: F401, F403
from .github import *  # noqa: F401, F403
from .celery import *  # noqa: F401, F403
